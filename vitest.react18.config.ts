import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// peerDependencies promises react >=18, but the rest of this repo runs on the root ^19
// install. This config points "react"/"react-dom" imports at an isolated React 18 install
// under test/fixtures/react18/node_modules instead, so the test below renders through an
// actual React 18 runtime.
//
// Not done via an npm alias (resolve.alias to a renamed package): react-dom's own internal
// `require("react")` calls are plain CommonJS, invisible to Vite's import-based resolver, so
// they'd hoist straight back to the real root react (^19) and fail with "Cannot read
// properties of undefined (reading 'ReactCurrentDispatcher')". A real nested install
// sidesteps this because that `require("react")` resolves via plain Node resolution to the
// adjacent nested react - no interception needed.
const fixtureDir = resolvePath(dirname(fileURLToPath(import.meta.url)), "test/fixtures/react18");
const reactDir = resolvePath(fixtureDir, "node_modules/react");
const reactDomDir = resolvePath(fixtureDir, "node_modules/react-dom");

export default defineConfig({
  resolve: {
    alias: [
      { find: /^react$/, replacement: reactDir },
      { find: /^react\/(.*)$/, replacement: `${reactDir}/$1` },
      { find: /^react-dom$/, replacement: reactDomDir },
      { find: /^react-dom\/(.*)$/, replacement: `${reactDomDir}/$1` },
    ],
  },
  test: {
    environment: "happy-dom",
    globals: true,
    include: ["src/react/react18.smoke.test.tsx"],
  },
});
