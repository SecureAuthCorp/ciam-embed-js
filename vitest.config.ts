import { defineConfig, configDefaults } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    // Runs only under vitest.react18.config.ts, which redirects react/react-dom to an
    // isolated React 18 install — running it here too would silently re-run it against
    // React 19 and mask a config drift that broke the redirect. The same goes for the Vue 3.3
    // smoke test under vitest.vue33.config.ts.
    exclude: [
      ...configDefaults.exclude,
      "src/react/react18.smoke.test.tsx",
      "src/vue/vue33.smoke.test.ts",
    ],
  },
});
