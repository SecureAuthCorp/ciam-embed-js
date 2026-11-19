import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// peerDependencies promises `react: ">=18"`, but every other test in this repo runs on the
// react/react-dom installed at the top level (^19). This config points every "react"/
// "react-dom" import (and subpaths) at an isolated React 18 install instead — one with its
// own node_modules under test/fixtures/react18, entirely separate from the root ^19 tree —
// so the one test selected below renders through an actual React 18 runtime.
//
// This isn't done with npm aliases (react18@npm:react@^18) resolved via resolve.alias: React
// 18's own package code calls `require("react")` internally (e.g. react-dom reading the
// shared internals react exposes), and those are plain CommonJS `require` calls inside a
// third-party dependency — Vite's resolver (and therefore resolve.alias) only sees `import`
// statements it can statically analyze, never a dependency's own runtime `require`. Aliasing
// bare "react"/"react-dom" to differently-named npm packages leaves every internal require
// inside react-dom's own files still resolving "react" via plain Node resolution, which
// hoists straight back to the real top-level react (^19) — proven empirically: it fails with
// "Cannot read properties of undefined (reading 'ReactCurrentDispatcher')", React's own
// cross-version guard. A real nested install sidesteps this because react-dom's internal
// `require("react")` is satisfied by Node's own resolution finding the adjacent nested react
// in the same node_modules directory — no interception needed.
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
