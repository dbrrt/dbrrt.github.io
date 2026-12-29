import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://dbrrt.github.io",
  base: "/",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: {
      theme: "min-light",
    },
  },
  integrations: [sitemap()],
});
