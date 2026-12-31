// Builds the site and opens it in an installed browser: Edge on Windows, Chrome elsewhere.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { build, preview } from "vite";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT ?? 5324);
const address = `http://localhost:${port}/Shiftzen/`;

let server;
let browser;

before(async () => {
  await build({ root, logLevel: "warn" });
  server = await preview({ root, preview: { port, strictPort: true } });
  browser = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : "chrome" });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

// Every test has its own visitor and fails if the page reports an error or a warning.
function pageTest(name, check, options = {}) {
  test(name, async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
    const page = await context.newPage();
    const problems = [];
    page.setDefaultTimeout(5000);
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    try {
      await page.goto(address);
      await check(page, (label) => page.getByRole("button", { name: label, exact: true }));
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  });
}

async function fillMove(page) {
  await page.getByRole("button", { name: "Empty all fields" }).click();
  await page.getByLabel("From", { exact: true }).fill("Indiranagar, Bangalore");
  await page.getByLabel("To", { exact: true }).fill("Kothrud, Pune");
  await page.getByLabel("Day of the move").fill("2028-02-29");
  await page.getByLabel("Beds").fill("2");
}

async function fillQuote(page, index, amounts) {
  const fields = page.locator("#quotes fieldset").nth(index).locator("input");
  for (const [i, amount] of amounts.entries()) await fields.nth(i).fill(amount);
}

const resultOf = (page, index) => page.locator("#quotes output").nth(index).innerText();

describe("the page", { concurrency: 2 }, () => {
  pageTest("the copied message is the one on the page", async (page, button) => {
    await fillMove(page);
    await page.getByLabel("Floor, from").fill("3");
    await page.getByLabel("Lift, from").check();
    await button("Copy").click();
    await page.getByText("Message copied").waitFor();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(copied.replaceAll("\r", ""), await page.locator("#message").textContent());
    assert.match(copied, /Bangalore \(floor 3, with a lift\)/);

    await page.getByLabel("Beds").fill("3");
    assert.equal(await page.getByRole("status").first().innerText(), "");
  }, { permissions: ["clipboard-read", "clipboard-write"] });

  pageTest("an unfinished request says what is missing and goes there", async (page, button) => {
    await button("Empty all fields").click();
    await button("Copy").click();
    assert.equal(await page.getByText("Enter where the move starts.").isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement.id), "from");

    await fillMove(page);
    await page.getByLabel("Beds").fill("");
    await page.getByRole("link", { name: "WhatsApp" }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "item-bed");
    assert.equal(page.context().pages().length, 1);
  });

  pageTest("the links carry the whole message", async (page) => {
    await fillMove(page);
    const message = await page.locator("#message").textContent();
    const read = async (name, field) => {
      const href = await page.getByRole("link", { name }).getAttribute("href");
      return new URL(href).searchParams.get(field);
    };
    assert.equal(await read("WhatsApp", "text"), message);
    assert.equal(await read("E-mail", "body"), message);
  });

  pageTest("the first visit shows a marked example until the fields are emptied", async (page, button) => {
    const note = page.getByText("Its movers and prices are made up.");
    assert.equal(await note.isVisible(), true);
    assert.equal(await resultOf(page, 0), "₹33,229 in total");
    assert.equal(await resultOf(page, 1), "₹29,400 in total, the lowest complete quote");

    await button("Empty all fields").click();
    assert.equal(await note.count(), 0);
    assert.equal(await resultOf(page, 1), "Enter the amounts from the quote.");
  });

  pageTest("a quote with a gap or a wrong amount is not the lowest", async (page) => {
    await fillQuote(page, 1, ["Mover B", "28,000", "0", "0", "", "5"]);
    assert.equal(await resultOf(page, 1), "At least ₹29,400. Still ask about: Insurance.");
    await fillQuote(page, 1, ["Mover B", "28k"]);
    assert.match(await resultOf(page, 1), /^Correct the marked amounts/);
  });

  pageTest("quotes can be added up to six and removed down to one", async (page, button) => {
    await button("Empty all fields").click();
    for (let count = 2; count < 6; count += 1) await button("Add a quote").click();
    assert.equal(await button("Add a quote").isDisabled(), true);

    for (let count = 6; count > 1; count -= 1) await button("Remove Mover 1").click();
    assert.equal(await button("Remove Mover 1").isDisabled(), true);
  });

  pageTest("a reload keeps the entries until they are emptied", async (page, button) => {
    await fillMove(page);
    await fillQuote(page, 0, ["Mover A"]);
    await page.reload();
    assert.equal(await page.getByLabel("Beds").inputValue(), "2");
    assert.equal(await button("Remove Mover A").isVisible(), true);

    await button("Empty all fields").click();
    await page.reload();
    assert.equal(await page.getByLabel("From", { exact: true }).inputValue(), "");
    assert.equal(await button("Remove Mover A").count(), 0);
  });

  pageTest("the page asks no other server for anything", async (page) => {
    const servers = new Set();
    page.on("request", (request) => servers.add(new URL(request.url()).host));
    await page.reload();
    await fillMove(page);
    assert.deepEqual([...servers], [`localhost:${port}`]);
  });

  pageTest("on a small phone the page fits with narrow and wide fonts", async (page) => {
    for (const font of ["system-ui", "Verdana, 'DejaVu Sans'"]) {
      await page.addStyleTag({ content: `* { font-family: ${font} !important; }` });
      const buttonTops = await page.locator("#message + div > *").evaluateAll((all) => all.map((b) => b.offsetTop));
      assert.equal(new Set(buttonTops).size, 1, `the three buttons stand in one row with ${font}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360, font);
    }
  }, { viewport: { width: 360, height: 800 } });

  for (const width of [360, 768, 1440]) {
    pageTest(`at ${width} px it fits and axe finds nothing`, async (page) => {
      await fillMove(page);
      await fillQuote(page, 0, ["A mover with a really long company name and no space left", "22,000", "x"]);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

      await page.addScriptTag({ path: axe });
      const faults = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`));
      assert.deepEqual(faults, []);
    }, { viewport: { width, height: 800 } });
  }
});
