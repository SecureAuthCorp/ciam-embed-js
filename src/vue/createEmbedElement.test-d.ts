// Type-only assertions, checked by `tsc --noEmit` (the "typecheck" script). Plain `.ts`
// with `h()` rather than Vue TSX, which would clash with this program's React JSX setting.
import { describe, expectTypeOf, it } from "vitest";
import { h } from "vue";
import type { SaErrorDetail, SaViewChangedDetail } from "../generated/contract.js";
import { createEmbedElement } from "./createEmbedElement.js";

const SaSelfService = createEmbedElement("sa-self-service");

describe("vue EmbedElementProps", () => {
  it("accepts contract attributes, Vue class and style values, and typed listeners", () => {
    h(SaSelfService, {
      view: "profile",
      class: ["a", { b: true }],
      style: "height: 600px",
      onReady: () => {},
      onError: (detail) => expectTypeOf(detail).toEqualTypeOf<SaErrorDetail>(),
      onViewChanged: (detail) => expectTypeOf(detail).toEqualTypeOf<SaViewChangedDetail>(),
    });
  });

  it("rejects a view the contract does not define", () => {
    // @ts-expect-error - not a view the contract defines
    h(SaSelfService, { view: "nope" });
  });

  it("rejects a view-changed listener expecting the wrong detail", () => {
    // @ts-expect-error - the detail's view is one of the contract's views
    h(SaSelfService, { onViewChanged: (detail: { view: "nope" }) => detail });
  });
});
