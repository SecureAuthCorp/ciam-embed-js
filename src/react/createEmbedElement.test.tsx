import { render } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { createEmbedElement } from "./createEmbedElement.js";

const SaSelfService = createEmbedElement("sa-self-service");

describe("createEmbedElement", () => {
  // forwardRef is what makes `ref` work on React 18, where a plain function component
  // never receives it. Our tests run on React 19, where both forms work — so only this
  // assertion catches a regression to a plain function component.
  it("is a forwardRef component, not a plain function component", () => {
    expect((SaSelfService as { $$typeof?: symbol }).$$typeof).toBe(
      Symbol.for("react.forward_ref"),
    );
  });

  it("forwards the ref to the underlying element", () => {
    const ref = createRef<HTMLElement>();
    render(<SaSelfService ref={ref} />);

    expect(ref.current).toBe(document.querySelector("sa-self-service"));
  });

  it("renders its tag with contract attributes passed through", () => {
    const { container } = render(<SaSelfService view="profile" className="pane" />);
    const el = container.querySelector("sa-self-service")!;

    expect(el.getAttribute("view")).toBe("profile");
    expect(el).toHaveClass("pane");
  });

  // className wins deliberately: it's the React-idiomatic prop, and the one our own types
  // steer consumers toward — not an artifact of spread order.
  it("prefers className over class when both are supplied", () => {
    const { container } = render(<SaSelfService class="legacy" className="pane" />);
    const el = container.querySelector("sa-self-service")!;

    expect(el.getAttribute("class")).toBe("pane");
  });

  // React 18 serializes `hidden={false}` on a custom element as the literal attribute
  // `hidden="false"`; HTML treats any attribute value, including that string, as present and
  // therefore true. Our tests run on React 19, which simply omits the attribute for `false` —
  // so this only proves the prop is handled explicitly rather than left to React's own
  // (version-dependent) serialization; src/react/react18.smoke.test.tsx is what actually
  // proves React 18 agrees.
  it("does not set the hidden attribute when hidden is false", () => {
    const { container } = render(<SaSelfService hidden={false} />);
    const el = container.querySelector("sa-self-service")!;

    expect(el.hasAttribute("hidden")).toBe(false);
  });

  it("sets the hidden attribute when hidden is true", () => {
    const { container } = render(<SaSelfService hidden={true} />);
    const el = container.querySelector("sa-self-service")!;

    expect(el.hasAttribute("hidden")).toBe(true);
  });

  it("applies a CSSProperties style object to the element", () => {
    const { container } = render(<SaSelfService style={{ color: "rgb(255, 0, 0)" }} />);
    const el = container.querySelector("sa-self-service")! as HTMLElement;

    expect(el.style.color).toBe("rgb(255, 0, 0)");
  });

  // custom-element events do not reach React's synthetic system
  it("delivers sa-error to onError as its detail", () => {
    const onError = vi.fn();
    const { container } = render(<SaSelfService onError={onError} />);

    container
      .querySelector("sa-self-service")!
      .dispatchEvent(new CustomEvent("sa-error", { detail: { type: "forbidden" } }));

    expect(onError).toHaveBeenCalledWith({ type: "forbidden" });
  });

  it("does not leak the callback props onto the DOM element", () => {
    const { container } = render(<SaSelfService onReady={() => {}} view="profile" />);
    const el = container.querySelector("sa-self-service")!;

    expect(el.hasAttribute("onReady")).toBe(false);
    expect(el.hasAttribute("onready")).toBe(false);
  });

  it("stops delivering events after unmount", () => {
    const onReady = vi.fn();
    const { container, unmount } = render(<SaSelfService onReady={onReady} />);
    const el = container.querySelector("sa-self-service")!;
    unmount();

    el.dispatchEvent(new CustomEvent("sa-ready"));

    expect(onReady).not.toHaveBeenCalled();
  });

  it("does not re-listen on every render when the callback prop is a fresh inline arrow", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { container, rerender } = render(<SaSelfService onReady={first} />);
    const el = container.querySelector("sa-self-service")!;
    const addEventListenerSpy = vi.spyOn(el, "addEventListener");

    // A fresh arrow each render is the obvious way to write this — nothing in the API tells
    // a consumer to memoize it, so the component must not need them to.
    rerender(<SaSelfService onReady={() => second()} />);

    expect(addEventListenerSpy).not.toHaveBeenCalled();

    el.dispatchEvent(new CustomEvent("sa-ready"));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
