import { describe, expectTypeOf, it } from "vitest";
import "./index.js";

describe("JSX.IntrinsicElements augmentation (framework-agnostic)", () => {
  it("accepts a contract attribute and rejects one outside its union", () => {
    expectTypeOf<JSX.IntrinsicElements["sa-self-service"]>().toHaveProperty("view");
    expectTypeOf<JSX.IntrinsicElements["sa-self-service"]["view"]>().toEqualTypeOf<
      "profile" | "security" | "privacy" | "applications" | undefined
    >();
  });

  it("proves a value outside the contract's union is actually rejected", () => {
    // @ts-expect-error "nope" is not part of the sa-self-service view union
    const bad: JSX.IntrinsicElements["sa-self-service"]["view"] = "nope";
    void bad;
  });

  it("still carries the plain HTML attributes the contract bakes in", () => {
    expectTypeOf<JSX.IntrinsicElements["sa-self-service"]>().toHaveProperty("id");
    expectTypeOf<JSX.IntrinsicElements["sa-self-service"]>().toHaveProperty("className");
  });
});
