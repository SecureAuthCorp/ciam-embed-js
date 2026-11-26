/** @jsxRuntime classic */
/** @jsx __notReact__.createElement */
// The two pragmas above force literal JSX in *this file only* through the bare global
// `JSX` namespace that `./index.js` augments. Without them, this repo's own tsconfig (jsx:
// "react-jsx") would send every `<tag />` through React's automatic runtime instead — and,
// separately, `@types/react` exposes a global `React` namespace unconditionally (whether or
// not anything imports it), which classic mode prefers over the bare global whenever one is
// in scope. `@jsx __notReact__.createElement` points classic mode at a namespace name that
// resolves to nothing, so it falls through to the one namespace this file actually augments.
import { describe, it } from "vitest";
import "./index.js";

describe("JSX.IntrinsicElements augmentation (framework-agnostic)", () => {
  it("compiles a contract attribute written as literal JSX", () => {
    const element = <sa-self-service view="profile" />;
    void element;
  });

  it("rejects a value outside the contract's union, written as literal JSX", () => {
    // @ts-expect-error "nope" is not part of the sa-self-service view union
    const element = <sa-self-service view="nope" />;
    void element;
  });
});
