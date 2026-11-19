import { defineConfig } from "vitest/config";

// src/jsx/react.ts augments the same global `JSX.IntrinsicElements` that src/jsx/index.ts
// does, with a different type per tag — exactly what a real consumer never has in one
// program (they import one `./jsx*` entry, not both). The main tsconfig.json excludes this
// file and its test for that reason; this config gives it an isolated program — via
// tsconfig.jsx-react.json, which excludes src/jsx/index.ts instead — so it still gets
// checked, just never together with the file it would conflict with.
export default defineConfig({
  test: {
    environment: "happy-dom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    // This config exists purely for typecheck.include below; it runs no regular tests.
    include: [],
    typecheck: {
      tsconfig: "./tsconfig.jsx-react.json",
      // typecheck's own include defaults to every *.test-d.ts(x) in the project — it
      // ignores `test.include` above — which would otherwise pull jsx.test-d.tsx back in
      // here too and defeat the isolation this config exists for.
      include: ["src/jsx/react.test-d.tsx", "src/jsx/react.global.test-d.tsx"],
    },
  },
});
