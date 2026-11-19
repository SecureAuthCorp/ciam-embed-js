// Type-only assertions for EmbedElementProps. Named `*.test-d.tsx` so plain `vitest run`
// never executes it (it doesn't match that include glob) — it's checked by `tsc --noEmit`
// (the "typecheck" script), which type-checks every file this project includes regardless
// of name. See src/jsx/jsx.test-d.tsx for the same convention.
import { describe, it } from "vitest";
import { createEmbedElement } from "./createEmbedElement.js";

const SaSelfService = createEmbedElement("sa-self-service");

describe("EmbedElementProps — style", () => {
  it("accepts a CSSProperties object", () => {
    const element = <SaSelfService style={{ color: "red" }} />;
    void element;
  });

  it("rejects a style string", () => {
    // The generated contract types `style` as `string | Record<string, string | number>`,
    // which a plain tag (`<sa-self-service style="..." />`) legitimately accepts — it's an
    // HTML attribute there. EmbedElementProps narrows it to CSSProperties instead, because
    // React throws at render time for a string style; without the narrowing this line
    // compiles clean and the mistake only surfaces in the browser.
    // @ts-expect-error - style must be CSSProperties, not the raw contract union
    const element = <SaSelfService style="color: red" />;
    void element;
  });
});
