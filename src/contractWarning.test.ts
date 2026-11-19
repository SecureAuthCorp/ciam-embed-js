import { describe, expect, it, vi } from "vitest";
import { warnOnUnservedElements } from "./contractWarning.js";
import type { EmbedViewManifestEntry } from "./generated/contract.js";

const manifest = [
  { tag: "sa-self-service" },
  { tag: "sa-self-service-profile" },
] as unknown as EmbedViewManifestEntry[];

describe("warnOnUnservedElements", () => {
  it("names an element the deployment does not serve", () => {
    document.body.innerHTML =
      "<sa-self-service></sa-self-service><sa-self-service-applications></sa-self-service-applications>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, warn);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("sa-self-service-applications");
  });

  it("says nothing when every placed element is served", () => {
    document.body.innerHTML = "<sa-self-service></sa-self-service>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, warn);

    expect(warn).not.toHaveBeenCalled();
  });

  it("ignores non-sa elements", () => {
    document.body.innerHTML = "<div></div><my-widget></my-widget>";
    const warn = vi.fn();

    warnOnUnservedElements(document, manifest, warn);

    expect(warn).not.toHaveBeenCalled();
  });
});
