import { defineConfig } from "vitest/config";

// src/jsx/react.ts augments the same global JSX.IntrinsicElements as src/jsx/index.ts, with
// a different type per tag - never both in one real program. The main tsconfig.json excludes
// this file for that reason; this config checks it in isolation via tsconfig.jsx-react.json,
// which excludes src/jsx/index.ts instead.
export default defineConfig({
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    // This config exists purely for typecheck.include below; it runs no regular tests.
    include: [],
    typecheck: {
      tsconfig: "./tsconfig.jsx-react.json",
      // typecheck.include ignores test.include above and defaults to every *.test-d.ts(x)
      // in the project, which would pull jsx.test-d.tsx back in and defeat this isolation.
      include: ["src/jsx/react.test-d.tsx", "src/jsx/react.global.test-d.tsx"],
    },
  },
});
