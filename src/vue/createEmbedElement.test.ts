import { afterEach, describe, expect, it, vi } from "vitest";
import { Suspense, createApp, defineComponent, h, nextTick, ref } from "vue";
import type { App, Ref } from "vue";
import { createEmbedElement } from "./createEmbedElement.js";

const SaSelfService = createEmbedElement("sa-self-service");

let app: App | undefined;

function mount(props: Ref<Record<string, unknown>>, slot?: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  app = createApp({
    render: () => h(SaSelfService, props.value, slot ? { default: slot } : undefined),
  });
  app.mount(host);
  return host.querySelector("sa-self-service") as HTMLElement;
}

afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
});

describe("createEmbedElement (vue)", () => {
  it("renders its tag with contract attributes and class passed through", () => {
    const el = mount(ref({ view: "profile", class: "pane" }));

    expect(el.getAttribute("view")).toBe("profile");
    expect(el).toHaveClass("pane");
  });

  it("applies a style object to the element", () => {
    const el = mount(ref({ style: { height: "600px" } }));

    expect(el.style.height).toBe("600px");
  });

  // React 18 needed a hand fix for this; a regression here would hide the whole view.
  it("does not set the hidden attribute when hidden is false", () => {
    const el = mount(ref({ hidden: false }));

    expect(el.hasAttribute("hidden")).toBe(false);
  });

  it("sets the hidden attribute when hidden is true", () => {
    const el = mount(ref({ hidden: true }));

    expect(el.hasAttribute("hidden")).toBe(true);
  });

  it("updates the attribute when a prop changes after mount", async () => {
    const props = ref<Record<string, unknown>>({ view: "profile" });
    const el = mount(props);

    props.value = { view: "security" };
    await nextTick();

    expect(el.getAttribute("view")).toBe("security");
  });

  it("emits error with the sa-error event detail", () => {
    const onError = vi.fn();
    const el = mount(ref({ onError }));

    el.dispatchEvent(new CustomEvent("sa-error", { detail: { type: "unauthorized" } }));

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith({ type: "unauthorized" });
  });

  it("emits ready with no arguments", () => {
    const onReady = vi.fn();
    const el = mount(ref({ onReady }));

    el.dispatchEvent(new CustomEvent("sa-ready"));

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith();
  });

  it("emits view-changed with the sa-view-changed event detail", () => {
    const onViewChanged = vi.fn();
    const el = mount(ref({ onViewChanged }));

    el.dispatchEvent(new CustomEvent("sa-view-changed", { detail: { view: "security" } }));

    expect(onViewChanged).toHaveBeenCalledWith({ view: "security" });
  });

  // init resolves after mount, so the element normally upgrades under an existing listener.
  it("delivers events dispatched after the element is defined later", () => {
    const onError = vi.fn();
    const el = mount(ref({ onError }));

    customElements.define("sa-self-service", class extends HTMLElement {});
    el.dispatchEvent(new CustomEvent("sa-error", { detail: { type: "forbidden" } }));

    expect(onError).toHaveBeenCalledWith({ type: "forbidden" });
  });

  it("delivers events an already-defined element dispatches while it connects", () => {
    customElements.define(
      "sa-self-service-privacy",
      class extends HTMLElement {
        connectedCallback() {
          this.dispatchEvent(new CustomEvent("sa-ready"));
        }
      },
    );
    const SaSelfServicePrivacy = createEmbedElement("sa-self-service-privacy");
    const onReady = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    app = createApp({ render: () => h(SaSelfServicePrivacy, { onReady }) });
    app.mount(host);

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("unmounts inside a pending Suspense boundary without throwing", () => {
    const Pending = defineComponent({
      async setup() {
        await new Promise(() => {});
        return () => null;
      },
    });
    const host = document.createElement("div");
    document.body.append(host);
    app = createApp({
      render: () => h(Suspense, null, { default: () => h("div", [h(SaSelfService), h(Pending)]) }),
    });
    app.mount(host);

    expect(() => app!.unmount()).not.toThrow();
    app = undefined;
  });

  it("delivers events once a Suspense boundary resolves", async () => {
    let resolve!: () => void;
    const pending = new Promise<void>((r) => (resolve = r));
    const Async = defineComponent({
      async setup() {
        await pending;
        return () => null;
      },
    });
    const onReady = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    app = createApp({
      render: () =>
        h(Suspense, null, { default: () => h("div", [h(SaSelfService, { onReady }), h(Async)]) }),
    });
    app.mount(host);
    resolve();
    await new Promise((r) => setTimeout(r));
    const el = host.querySelector("sa-self-service")!;

    el.dispatchEvent(new CustomEvent("sa-ready"));

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("does not leak listener props onto the element", () => {
    const el = mount(ref({ onError: () => {}, onReady: () => {}, view: "profile" }));

    for (const name of ["onerror", "onError", "onready", "onReady"]) {
      expect(el.hasAttribute(name)).toBe(false);
    }
  });

  it("stops delivering events after unmount", () => {
    const onReady = vi.fn();
    const el = mount(ref({ onReady }));
    app!.unmount();
    app = undefined;

    el.dispatchEvent(new CustomEvent("sa-ready"));

    expect(onReady).not.toHaveBeenCalled();
  });

  it("renders default slot content inside the element", () => {
    const el = mount(ref({}), () => h("span", { class: "inner" }, "hi"));

    expect(el.querySelector("span.inner")?.textContent).toBe("hi");
  });

  it("exposes the element as $el on a template ref", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const elementRef = ref<{ $el: unknown } | null>(null);
    app = createApp({ render: () => h(SaSelfService, { ref: elementRef }) });
    app.mount(host);
    await nextTick();

    expect(elementRef.value?.$el).toBe(host.querySelector("sa-self-service"));
  });
});
