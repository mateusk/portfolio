// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    "@nuxt/content",
    "@nuxt/fonts",
    "@nuxt/image",
    "@vercel/analytics/nuxt",
  ],
  app: {
    head: {
      title: "Mateus Knelsen",
      htmlAttrs: { lang: "en" },
    },
  },
  css: ["~/assets/css/tokens.css"],
  fonts: {
    families: [
      { name: "EB Garamond", provider: "google" },
      { name: "Hanken Grotesk", provider: "google", weights: ["300 700"] },
    ],
  },
  devtools: { enabled: true },
  // Both are part of the home page now.
  routeRules: {
    "/about": { redirect: "/" },
    "/contact": { redirect: "/" },
  },
  compatibilityDate: "2024-04-03",
  hooks: {
    // ponytail: @nuxt/vite-builder 4.7.1 still sets css.devSourcemap, which
    // Vite 8.4 deprecated. Move it to dev.sourcemap.css; drop this hook once
    // Nuxt does it itself.
    "vite:extendConfig"(config) {
      const value = config.css?.devSourcemap;
      if (value === undefined) return;
      delete config.css!.devSourcemap;
      const dev = ((config as any).dev ??= {});
      dev.sourcemap = { ...(typeof dev.sourcemap === "object" ? dev.sourcemap : {}), css: value };
    },
  },
});
