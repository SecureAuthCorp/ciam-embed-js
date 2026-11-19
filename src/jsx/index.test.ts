import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = dirname(fileURLToPath(import.meta.url));

describe("the framework-agnostic jsx entry", () => {
  it("never imports from react — the dependency must not creep back in", () => {
    const source = readFileSync(resolve(__dirname, "./index.ts"), "utf8");

    // Prose comments may still name React/Preact/Solid as consumers of the global
    // namespace; what must never reappear is an actual module reference.
    expect(source).not.toMatch(/from\s+["']react["']|declare\s+module\s+["']react["']/);
  });
});
