// Runs only under `npm run test:react18` (vitest.react18.config.ts), which redirects
// "react"/"react-dom" to an isolated React 18 install. Every other test in this repo runs on
// React 19 — peerDependencies promises `react: ">=18"`, and React 19 is the release that
// shipped full custom-elements support, so the bottom of our supported range was otherwise
// completely unverified. Renders directly with react-dom's own `createRoot` rather than
// `@testing-library/react`, whose own internal `require("react-dom")` is a plain CommonJS
// call that bypasses Vite's resolver (and so this config's redirect) entirely — see
// vitest.react18.config.ts for why that rules out aliasing as a fix.
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { SaSelfService } from "./generated/components.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("react18 smoke test", () => {
  it("renders attributes, forwards the ref, and delivers a custom event under React 18", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const ref: { current: HTMLElement | null } = { current: null };
    const onError = vi.fn();

    act(() => {
      root.render(
        createElement(SaSelfService, { ref, view: "profile", className: "pane", onError }),
      );
    });

    const el = container.querySelector("sa-self-service")!;
    expect(el.getAttribute("view")).toBe("profile");
    expect(el.getAttribute("class")).toBe("pane");
    expect(ref.current).toBe(el); // this is what forwardRef exists for

    act(() => {
      el.dispatchEvent(new CustomEvent("sa-error", { detail: { type: "forbidden" } }));
    });
    expect(onError).toHaveBeenCalledWith({ type: "forbidden" });

    act(() => {
      root.unmount();
    });
    document.body.removeChild(container);
  });

  // The boundary bug this smoke config exists to catch: React 18 serializes a boolean prop on
  // a custom (dash) element as a literal stringified attribute rather than treating it as a
  // true HTML boolean attribute, so `hidden={false}` becomes `hidden="false"` — present, and
  // therefore true in HTML regardless of its value. `hidden={!isOpen}` is ordinary code, and
  // it silently inverts across our promised `react: ">=18"` range unless handled explicitly.
  it("does not render the hidden attribute for hidden={false} under React 18", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(createElement(SaSelfService, { hidden: false }));
    });

    const el = container.querySelector("sa-self-service")!;
    expect(el.hasAttribute("hidden")).toBe(false);

    act(() => {
      root.unmount();
    });
    document.body.removeChild(container);
  });
});
