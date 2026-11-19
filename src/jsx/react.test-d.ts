import { describe, expectTypeOf, it } from "vitest";
import "./react.js";

describe("React.JSX.IntrinsicElements augmentation (React 19)", () => {
  it("accepts a contract attribute and rejects one outside its union", () => {
    expectTypeOf<React.JSX.IntrinsicElements["sa-self-service"]>().toHaveProperty("view");
    expectTypeOf<React.JSX.IntrinsicElements["sa-self-service"]["view"]>().toEqualTypeOf<
      "profile" | "security" | "privacy" | "applications" | undefined
    >();
  });

  it("proves a value outside the contract's union is actually rejected", () => {
    // @ts-expect-error "nope" is not part of the sa-self-service view union
    const bad: React.JSX.IntrinsicElements["sa-self-service"]["view"] = "nope";
    void bad;
  });

  it("carries React's event handlers and ref, which only DetailedHTMLProps sources", () => {
    // onClick etc. come from HTMLAttributes; ref comes from ClassAttributes, which
    // DetailedHTMLProps mixes in and bare HTMLAttributes does not.
    expectTypeOf<React.JSX.IntrinsicElements["sa-self-service"]>().toHaveProperty("onClick");
    expectTypeOf<React.JSX.IntrinsicElements["sa-self-service"]>().toHaveProperty("ref");
  });
});
