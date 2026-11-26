import { describe, expect, it, vi } from "vitest";
import { warnOnUnservedElements } from "./contractWarning.js";
import type { EmbedViewManifestEntry } from "./generated/contract.js";

const deploymentUrl = "https://acp.example.com";

const manifest = [
  { tag: "sa-self-service" },
  { tag: "sa-self-service-profile" },
] as unknown as EmbedViewManifestEntry[];

describe("warnOnUnservedElements", () => {
  it("names an element the deployment does not serve", () => {
    document.body.innerHTML =
      "<sa-self-service></sa-self-service><sa-self-service-applications></sa-self-service-applications>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, deploymentUrl, warn);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("sa-self-service-applications");
  });

  it("says nothing when every placed element is served", () => {
    document.body.innerHTML = "<sa-self-service></sa-self-service>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, deploymentUrl, warn);

    expect(warn).not.toHaveBeenCalled();
  });

  it("ignores non-sa elements", () => {
    document.body.innerHTML = "<div></div><my-widget></my-widget>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, deploymentUrl, warn);

    expect(warn).not.toHaveBeenCalled();
  });

  it("warns once per tag, not once per element", () => {
    document.body.innerHTML =
      "<sa-self-service-applications></sa-self-service-applications>".repeat(3);
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, deploymentUrl, warn);

    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("ignores a tag that is already registered as a custom element", () => {
    customElements.define("sa-host-widget", class extends HTMLElement {});
    document.body.innerHTML = "<sa-host-widget></sa-host-widget>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, deploymentUrl, warn);

    expect(warn).not.toHaveBeenCalled();
  });

  it("does not throw when the manifest is missing or malformed", () => {
    document.body.innerHTML = "<sa-self-service-applications></sa-self-service-applications>";
    const warn = vi.fn();

    expect(() =>
      warnOnUnservedElements(
        document,
        undefined as unknown as EmbedViewManifestEntry[],
        deploymentUrl,
        warn,
      ),
    ).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
  });

  it("defaults to a complete console.warn naming both the element and the deployment", () => {
    document.body.innerHTML =
      "<sa-self-service-applications></sa-self-service-applications>";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    warnOnUnservedElements(document, manifest, deploymentUrl);

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const [message] = warnSpy.mock.calls[0] as [string];
    expect(message).toContain("sa-self-service-applications");
    expect(message).toContain(deploymentUrl);

    warnSpy.mockRestore();
  });
});
