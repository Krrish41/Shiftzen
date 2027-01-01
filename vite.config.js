import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The preview sends the same security headers as the live site, so that the tests notice a rule that blocks the page.
const { headers } = JSON.parse(readFileSync(new URL("vercel.json", import.meta.url)));
const everywhere = headers.find(({ source }) => source === "/(.*)").headers;

export default defineConfig({
  plugins: [react()],
  preview: { headers: Object.fromEntries(everywhere.map(({ key, value }) => [key, value])) },
  // Small files stay files, because the security headers allow no pictures or fonts inside the style sheet.
  // three.js is loaded after the page and is larger than the usual limit.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
});
