import { describe, it } from "vitest";
import "./react.js";

// This file's literal JSX compiles under this project's own default (automatic) jsx
// transform, which only ever reaches `React.JSX` — the React 19 side of ./react.js. The
// React 18 / classic-mode side (the bare global namespace) is a separate file,
// react.global.test-d.tsx, because exercising it needs a per-file pragma override that
// would change what this file's own default-mode assertions are proving.
describe("React.JSX.IntrinsicElements augmentation (React 19)", () => {
  it("compiles a contract attribute written as literal JSX", () => {
    const element = <sa-self-service view="profile" />;
    void element;
  });

  it("rejects a value outside the contract's union, written as literal JSX", () => {
    // @ts-expect-error "nope" is not part of the sa-self-service view union
    const element = <sa-self-service view="nope" />;
    void element;
  });

  it("compiles onClick, key and ref — only DetailedHTMLProps sources these", () => {
    const element = <sa-self-service view="profile" onClick={() => {}} key="k" ref={null} />;
    void element;
  });
});
