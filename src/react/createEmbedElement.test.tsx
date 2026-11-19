import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createEmbedElement } from "./createEmbedElement.js";

const SaSelfService = createEmbedElement("sa-self-service");

describe("createEmbedElement", () => {
  it("renders its tag with contract attributes passed through", () => {
    const { container } = render(<SaSelfService view="profile" className="pane" />);
    const el = container.querySelector("sa-self-service")!;

    expect(el.getAttribute("view")).toBe("profile");
    expect(el).toHaveClass("pane");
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
});
