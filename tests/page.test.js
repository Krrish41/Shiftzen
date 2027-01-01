// Builds the site and opens it in an installed browser: Edge on Windows, Chrome elsewhere.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { build, preview } from "vite";

const { source: axe } = createRequire(import.meta.url)("axe-core");
const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT ?? 5324);
const address = `http://localhost:${port}/`;

let server;
let browser;

before(async () => {
  await build({ root, logLevel: "warn" });
  server = await preview({ root, preview: { port, strictPort: true } });
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : "chrome",
    args: process.env.BROWSER_FLAGS?.split(" ") ?? ["--enable-gpu", "--ignore-gpu-blocklist"],
  });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

// Every test has its own visitor and fails if the page reports an error or a warning.
// A computer without a graphics chip shows a drawing instead of the 3D picture, so tests of the picture are skipped there.
function pageTest(name, check, { needsFilm = false, noFilm = false, isCovered = false, ...options } = {}) {
  test(name, async (t) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
    // No test reaches another server, so a link to WhatsApp can't open the program on this computer either.
    await context.route((url) => url.origin !== new URL(address).origin, (route) => route.abort());
    const page = await context.newPage();
    const problems = [];
    page.setDefaultTimeout(5000);
    // SLOWDOWN=6 runs the tests with a processor that is six times slower.
    if (process.env.SLOWDOWN) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.SLOWDOWN) });
    page.on("console", (message) => {
      const isFromDriver = /GL Driver Message|GPU stall/.test(message.text());
      if (["error", "warning"].includes(message.type()) && !isFromDriver) problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    if (noFilm) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    // A browser gives a window behind others about one picture a second.
    if (isCovered) await page.addInitScript(() => { window.requestAnimationFrame = (draw) => setTimeout(() => draw(performance.now()), 1000); });
    try {
      await page.goto(address);
      await page.waitForSelector("html.is-ready, html.no-film", { timeout: 20000 });
      if (needsFilm && await page.locator("html.no-film").count()) {
        t.skip("no graphics chip here");
        return;
      }
      await check(page, (label) => page.getByRole("button", { name: label, exact: true }));
      assert.deepEqual(problems, []);
    } finally {
      await context.close();
    }
  });
}

// Turns the calendar on until the day is there. "29 February 2028" is also part of a longer name.
async function chooseDay(page, day) {
  await page.getByLabel("Day of the move").first().click();
  const sheet = page.getByRole("dialog");
  while (!await sheet.getByRole("button", { name: day }).count()) await sheet.getByRole("button", { name: "Next month" }).click();
  await sheet.getByRole("button", { name: day }).click();
}

async function fillMove(page) {
  await goTo(page, ".pack");
  await page.getByRole("button", { name: "Empty all fields" }).click();
  await page.getByLabel("From", { exact: true }).fill("Indiranagar, Bangalore");
  await page.getByLabel("To", { exact: true }).fill("Kothrud, Pune");
  await chooseDay(page, "29 February 2028");
  await goTo(page, ".pack");
  await page.getByLabel("Beds").fill("2");
}

async function fillQuote(page, index, amounts) {
  const fields = page.locator("#quotes fieldset").nth(index).locator("input");
  for (const [i, amount] of amounts.entries()) await fields.nth(i).fill(amount);
}

// Largest difference of a colour value, 0 to 255, between two screenshots made small.
// Small, because a slow computer draws the picture less sharp, and single pixels never match exactly.
// On an empty page, because the security headers of the site allow no pictures from a script.
async function difference(page, ...shots) {
  const empty = await page.context().newPage();
  return empty.evaluate(async (shots) => {
    const [a, b] = await Promise.all(shots.map(async (shot) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const small = new OffscreenCanvas(64, 23).getContext("2d");
      small.imageSmoothingQuality = "high";
      small.drawImage(image, 0, 0, 64, 23);
      return small.getImageData(0, 0, 64, 23).data;
    }));
    return Math.max(...a.map((value, i) => Math.abs(value - b[i])));
  }, shots);
}
// Goes to a part of the page. The 3D picture follows the scroll position.
const goTo = (page, selector) => page.evaluate((part) =>
  scrollTo({ top: document.querySelector(part).offsetTop, behavior: "instant" }), selector);

// Two pictures of the truck with several drawn frames between them.
async function isMoving(page) {
  const shot = async () => (await page.screenshot({ clip: { x: 0, y: 70, width: 1280, height: 400 } })).toString("base64");
  await page.waitForTimeout(400);
  const first = await shot();
  await page.waitForTimeout(400);
  return first !== await shot();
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

    await goTo(page, ".pack");
    await page.getByLabel("Beds").fill("3");
    assert.equal(await page.locator("#request").getByRole("status").innerText(), "");
  }, { permissions: ["clipboard-read", "clipboard-write"] });

  pageTest("an unfinished request says what is missing and goes there", async (page, button) => {
    await button("Empty all fields").click();
    await button("Copy").click();
    assert.equal(await page.getByText("Enter where the move starts.").isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement.id), "from");

    await fillMove(page);
    await page.getByLabel("Beds").fill("");
    // The list is folded away by now and unfolds for the cursor.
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

  pageTest("the buttons change the load, the volume and the message", async (page, button) => {
    const volume = page.locator("#volume");
    assert.match(await volume.innerText(), /^6\.3 m³\s+2\.2 m of the truck$/);
    await button("Add one sofa").click();
    assert.match(await volume.innerText(), /^7\.6 m³/);
    assert.match(await page.locator("#message").textContent(), /- 1 sofa\n/);
    await button("Remove one sofa").click();
    assert.match(await volume.innerText(), /^6\.3 m³/);
    assert.equal(await button("Remove one sofa").isDisabled(), true);

    await page.getByLabel("Cars").fill("2");
    assert.match(await volume.innerText(), /2 trucks of 6 m each$/);
    await button("Empty all fields").click();
    assert.match(await volume.innerText(), /^0\.0 m³\s+The truck is empty$/);
  });

  pageTest("clicks in the same moment all count", async (page) => {
    await page.evaluate(() => {
      const press = (name) => document.querySelector(`button[aria-label="${name}"]`).click();
      for (const name of ["Add one sofa", "Add one sofa", "Add one desk", "One floor up, from", "One floor up, from"]) press(name);
    });
    assert.equal(await page.locator("#item-sofa").inputValue(), "2");
    assert.equal(await page.locator("#item-desk").inputValue(), "1");
    assert.equal(await page.locator("#fromFloor").inputValue(), "5");
  });

  pageTest("the fields show the numbers that count", async (page) => {
    const cartons = page.getByLabel("Cartons");
    const floor = page.getByLabel("Floor, from");
    for (const field of [cartons, floor]) {
      await field.fill("");
      await field.pressSequentially("-4e.");
      assert.equal(await field.inputValue(), "4");
    }
    // A value that comes in without the keyboard.
    await cartons.evaluate((field) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, "1.5");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    assert.equal(await cartons.inputValue(), "1");
    assert.match(await page.locator("#message").textContent(), /\(floor 4, no lift\)[^]*- 1 carton\n/);
  });

  pageTest("a day that is over is refused", async (page, button) => {
    // The calendar offers no such day, but entries from an earlier visit can hold one.
    await button("Add one sofa").click();
    await page.evaluate(() => {
      const entries = JSON.parse(localStorage.getItem("shiftzen"));
      entries.move.date = "2020-05-05";
      localStorage.setItem("shiftzen", JSON.stringify(entries));
    });
    await page.reload();
    assert.match(await page.locator(".sign").innerText(), /This day is over/);
    await button("Copy").click();
    assert.equal(await page.getByText("The day of the move is over. Choose a later one.").isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement.id), "date");
    assert.doesNotMatch(await page.locator("#message").textContent(), /2020/);
  });

  pageTest("the day and the city stand on the road sign", async (page) => {
    await fillMove(page);
    assert.match(await page.locator(".sign").innerText(), /^Pune[^]*Tuesday,? 29 February 2028$/);
  });

  pageTest("the calendar works with the keyboard and closes without a change", async (page) => {
    await chooseDay(page, "31 January 2028");
    const field = page.locator("#date");
    const sheet = page.getByRole("dialog");
    const at = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
    assert.match(await field.innerText(), /Mon,? 31 January 2028/);

    await field.press("Enter");
    assert.match(await at(), /31 January 2028/);
    for (const [key, day] of [["PageDown", "29 February"], ["ArrowRight", "1 March"], ["ArrowUp", "23 February"], ["Home", "21 February"], ["End", "27 February"]]) {
      await page.keyboard.press(key);
      assert.ok((await at()).includes(`${day} 2028`), `${key}: ${await at()}`);
    }
    await page.keyboard.press("Escape");
    assert.equal(await sheet.count(), 0);
    assert.match(await field.innerText(), /31 January 2028/);

    // Enter twice without a pause, as on a slow computer: the calendar closes and opens again.
    await field.press("Enter");
    await page.evaluate(async () => {
      document.activeElement.click();
      await Promise.resolve();
      document.activeElement.click();
    });
    await page.waitForTimeout(200);
    assert.equal(await sheet.count(), 1);
    assert.match(await at(), /31 January 2028/);
    await page.keyboard.press("Escape");

    await field.press("Enter");
    await page.mouse.click(5, 450);
    assert.equal(await sheet.count(), 0);
    await field.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.match(await field.innerText(), /1 February 2028/);
  });

  for (const viewport of [{ width: 360, height: 640 }, { width: 800, height: 380 }, { width: 1920, height: 935 }]) {
    pageTest(`at ${viewport.width} x ${viewport.height} the calendar lies inside the window`, async (page) => {
      await page.locator("#date").click();
      await page.waitForTimeout(600);
      const { x, y, width, height } = await page.getByRole("dialog").boundingBox();
      assert.ok(x >= 0 && y >= 0 && x + width <= viewport.width && y + height <= viewport.height, `${x} ${y} ${width} ${height}`);
    }, { viewport });
  }

  for (const reducedMotion of ["no-preference", "reduce"]) {
    pageTest(`the load list never lies across the middle of the picture (${reducedMotion})`, async (page, button) => {
      const highest = await page.evaluate(async () => {
        const board = document.querySelector(".board");
        const end = document.querySelector(".from").offsetTop;
        let free = 0;
        for (let y = 0; y <= end; y += 20) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          // What can be seen below the board while the board can be seen, too.
          const { top, bottom } = board.getBoundingClientRect();
          const clipped = Math.min(bottom, document.querySelector(".pack").getBoundingClientRect().bottom);
          if (clipped - top > 2 && clipped > 0) free = Math.max(free, innerHeight - clipped);
        }
        return free;
      });
      assert.ok(highest < 3, `${highest} px of the picture below the list`);

      // Back with the keyboard, the list unfolds.
      await page.locator("#item-car").focus();
      assert.equal(await button("Add one car").isVisible(), true);
      const { y, height } = await page.locator("#item-car").boundingBox();
      assert.ok(y > 0 && y + height <= 900 && height > 40, `${y} ${height}`);
    }, { needsFilm: true, reducedMotion });
  }

  pageTest("a drag across the picture selects no text, and one on the board does", async (page) => {
    const drag = async (from, to) => {
      await page.mouse.move(...from);
      await page.mouse.down();
      await page.mouse.move(...to, { steps: 20 });
      await page.mouse.up();
      return page.evaluate(() => getSelection().toString());
    };
    const title = await page.locator(".board h1").boundingBox();
    const middle = title.y + title.height / 2;
    assert.equal(await drag([600, 300], [1300, 600]), "");
    assert.equal(await drag([600, 300], [title.x + title.width / 2, middle]), "");
    assert.notEqual(await drag([title.x + 2, title.y + 10], [title.x + title.width - 2, title.y + title.height - 5]), "");

    await goTo(page, ".road");
    const sign = await page.locator(".sign h2").boundingBox();
    assert.equal(await drag([1500, 200], [sign.x + 40, sign.y + sign.height / 2]), "");
  }, { needsFilm: true, viewport: { width: 1920, height: 935 } });

  pageTest("a new thing changes the picture, and the button stops it", async (page, button) => {
    await page.waitForTimeout(4500);
    await button("Add one sofa").click();
    assert.equal(await isMoving(page), true);
    await button("Pause").click();
    assert.equal(await isMoving(page), false);
    await button("Play").click();
    await goTo(page, ".road");
    assert.equal(await isMoving(page), true);
  }, { needsFilm: true });

  pageTest("a stopped picture shows the finished load at once", async (page, button) => {
    const cut = { clip: { x: 0, y: 70, width: 1280, height: 460 } };
    // With the keyboard, because the picture gives way to the pointer.
    await button("Pause").press("Enter");
    for (const name of ["Cartons", "Beds", "Sofas"]) await page.getByLabel(name).fill("3");
    await page.waitForTimeout(300);
    const atOnce = (await page.screenshot(cut)).toString("base64");
    await button("Play").press("Enter");
    await page.waitForTimeout(6000);
    await button("Pause").press("Enter");
    await page.waitForTimeout(300);
    const later = (await page.screenshot(cut)).toString("base64");
    // The right load differs by 0 to 11 here, also on a slow computer. Goods that still hang in the air differ by 133.
    assert.ok(await difference(page, atOnce, later) < 40);
  }, { needsFilm: true });

  pageTest("with reduced motion the load is there at once and nothing moves", async (page, button) => {
    assert.equal(await button("Play").isVisible(), true);
    const pictures = new Set();
    for (const part of [".pack", ".from", ".road", ".to"]) {
      await goTo(page, part);
      assert.equal(await isMoving(page), false, part);
      pictures.add((await page.screenshot()).toString("base64"));
    }
    assert.equal(pictures.size, 4);
  }, { needsFilm: true, reducedMotion: "reduce" });

  pageTest("the truck drives away behind the questions", async (page) => {
    const share = async (part) => {
      await page.evaluate((part) => {
        const { offsetTop, offsetHeight } = document.querySelector(".questions");
        scrollTo({ top: offsetTop + part * (offsetHeight - innerHeight), behavior: "instant" });
      }, part);
      await page.waitForTimeout(600);
      return (await page.screenshot({ clip: { x: 980, y: 100, width: 920, height: 800 } })).toString("base64");
    };
    const lit = page.locator(".questions .is-asked");
    const near = await share(0);
    assert.match(await lit.innerText(), /^Is this price fixed/);
    const headline = await page.locator(".questions h2").boundingBox();
    const logo = await page.locator("header").first().boundingBox();
    assert.ok(headline.y > logo.y + logo.height, "the headline lies below the menu");
    const far = await share(1);
    assert.match(await lit.innerText(), /^How much do I pay in advance/);
    assert.ok(await difference(page, near, far) > 60);
  }, { needsFilm: true, reducedMotion: "reduce", viewport: { width: 1920, height: 935 } });
  pageTest("a covered window keeps the picture", async (page) => {
    await page.waitForTimeout(8000);
    assert.equal(await page.locator("html.has-film.is-ready").count(), 1);
    assert.equal(await page.evaluate(() => document.getElementById("film").width), 1280);
  }, { needsFilm: true, isCovered: true });

  pageTest("without WebGL a drawing shows the same load", async (page, button) => {
    const plan = page.getByRole("img", { name: "The truck from the side with everything in its place" });
    assert.equal(await plan.isVisible(), true);
    assert.equal(await plan.locator("rect[rx]").count(), 18);
    await button("Add one sofa").click();
    assert.equal(await plan.locator("rect[rx]").count(), 19);
    assert.equal(await button("Pause").count(), 0);
  }, { noFilm: true });

  pageTest("a quote with a gap or a wrong amount is not the lowest", async (page) => {
    await fillQuote(page, 1, ["Mover B", "28,000", "0", "0", "", "5"]);
    assert.equal(await resultOf(page, 1), "At least ₹29,400. Still ask about: Insurance.");
    await fillQuote(page, 1, ["Mover B", "28k"]);
    assert.match(await resultOf(page, 1), /^Correct the marked amounts/);
  });

  pageTest("pointer, finger and keyboard show what a part of the bar costs", async (page) => {
    const lines = page.locator(".part");
    const packing = page.locator(".bar").first().locator("span").nth(1);
    await packing.hover();
    assert.deepEqual(await lines.allInnerTexts(), ["Packing: ₹3,500, 11% of the total", "Packing: included"]);
    await page.mouse.move(5, 5);
    assert.equal(await lines.count(), 0);

    await packing.dispatchEvent("pointerup", { pointerType: "touch" });
    assert.equal(await lines.count(), 2);
    await packing.dispatchEvent("pointerup", { pointerType: "touch" });
    assert.equal(await lines.count(), 0);

    await page.locator("#quotes fieldset").first().locator("input").nth(5).focus();
    assert.deepEqual(await lines.allInnerTexts(), ["GST 18%: ₹5,069, 15% of the total", "GST 5%: ₹1,400, 5% of the total"]);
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
      await page.evaluate((name) => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(`* { font-family: ${name} !important; }`);
        document.adoptedStyleSheets = [sheet];
      }, font);
      const buttonTops = await page.locator("#message + div > *").evaluateAll((all) => all.map((b) => b.offsetTop));
      assert.equal(new Set(buttonTops).size, 1, `the three buttons stand in one row with ${font}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360, font);
      assert.ok(await page.evaluate(() => document.querySelector("nav").getBoundingClientRect().right) <= 360, `the menu fits with ${font}`);
    }
  }, { viewport: { width: 360, height: 800 } });

  for (const width of [360, 768, 1440]) for (const noFilm of [false, true]) {
    pageTest(`at ${width} px ${noFilm ? "without" : "with"} the 3D picture it fits and axe finds nothing`, async (page) => {
      await fillMove(page);
      await fillQuote(page, 0, ["A mover with a really long company name and no space left", "22,000", "x"]);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

      // At the top, because further down some text always lies under the menu, and axe would measure it there.
      await goTo(page, ".pack");
      await page.evaluate(axe);
      const faults = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`));
      assert.deepEqual(faults, []);
    }, { viewport: { width, height: 800 }, noFilm });
  }
});
