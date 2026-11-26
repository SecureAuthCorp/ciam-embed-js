/** @vitest-environment node */
import { createElement } from "react";
import { describe, expect, it } from "vitest";

describe("react entry — SSR", () => {
  it("imports and renders without a DOM", async () => {
    const { SaSelfService } = await import("./index.js");
    const { renderToString } = await import("react-dom/server");

    expect(renderToString(createElement(SaSelfService, { view: "profile" }))).toContain(
      "sa-self-service",
    );
  });
});
