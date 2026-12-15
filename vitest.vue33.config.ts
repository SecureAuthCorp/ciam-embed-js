import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// peerDependencies promises vue >=3.3, but the rest of this repo runs on the root ^3.5
// install. This config points "vue" imports at an isolated Vue 3.3 install under
// test/fixtures/vue33/node_modules instead, so the test below runs on an actual Vue 3.3
// runtime. A real nested install (not an npm alias) keeps Vue's own internal imports of
// @vue/runtime-dom and friends on 3.3 too, through plain Node resolution from that directory.
const vueDir = resolvePath(
  dirname(fileURLToPath(import.meta.url)),
  "test/fixtures/vue33/node_modules/vue",
);

export default defineConfig({
  resolve: {
    alias: [
      { find: /^vue$/, replacement: vueDir },
      { find: /^vue\/(.*)$/, replacement: `${vueDir}/$1` },
    ],
  },
  test: {
    environment: "happy-dom",
    globals: true,
    include: ["src/vue/vue33.smoke.test.ts"],
  },
});
