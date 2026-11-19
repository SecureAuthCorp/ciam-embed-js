/** @jsxRuntime classic */
/** @jsx __notReact__.createElement */
// Same two pragmas as jsx.test-d.tsx, same reason: force literal JSX in this file through
// the bare global `JSX` namespace, which `./react.js` also augments. This is the regression
// guard that matters most: a React 18 consumer whose checker reads the global namespace
// (not `React.JSX`) needs onClick/key/ref there too. react.test-d.tsx's default
// automatic-mode JSX only ever reaches `React.JSX`, so it cannot catch a loss here.
import { describe, it } from "vitest";
import "./react.js";

describe("JSX.IntrinsicElements augmentation via ./jsx/react (React 18 / classic mode)", () => {
  it("compiles onClick, key and ref on the bare global namespace too", () => {
    const element = <sa-self-service view="profile" onClick={() => {}} key="k" ref={null} />;
    void element;
  });
});
