import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages serves the site in a folder with the name of the repo.
  base: "/Shiftzen/",
  plugins: [react()],
  // three.js is loaded after the page and is larger than the usual limit.
  build: { chunkSizeWarningLimit: 700 },
});
