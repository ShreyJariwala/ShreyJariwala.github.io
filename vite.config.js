import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tools, appPages } from "./src/data/catalogue.js";

export default defineConfig({
  appType: "mpa",
  plugins: [react(), tailwindcss()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: [
        "index.html",
        ...tools.map(tool => tool.id + "/index.html"),
        ...appPages.map(page => page.href.slice(1) + "index.html"),
      ],
    },
  },
});
