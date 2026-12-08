// Runs under `npm run test:vue33` (vitest.vue33.config.ts), which redirects "vue" to an
// isolated Vue 3.3 install.
import { createApp, h, nextTick, version } from "vue";
import { describe, expect, it, vi } from "vitest";
import { init } from "../loader.js";
import { SaSelfService, SecureAuthEmbedProvider } from "./index.js";

vi.mock("../loader.js", () => ({
  init: vi.fn().mockResolvedValue(undefined),
}));

describe("vue 3.3 smoke test", () => {
  // Without this, a broken alias would silently run the test on the root Vue 3.5.
  it("runs on Vue 3.3", () => {
    expect(version.startsWith("3.3.")).toBe(true);
  });

  it("renders attributes, initialises, and delivers a custom event under Vue 3.3", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const onError = vi.fn();
    const config = {
      deploymentUrl: "https://acp.example.com",
      tenantId: "tenant-1",
      serverId: "server-1",
      tokenProvider: () => "token",
    };
    const app = createApp({
      render: () =>
        h(SecureAuthEmbedProvider, { config }, () =>
          h(SaSelfService, { view: "profile", class: "pane", onError }),
        ),
    });
    app.mount(host);
    await nextTick();

    const el = host.querySelector("sa-self-service")!;
    expect(el.getAttribute("view")).toBe("profile");
    expect(el.getAttribute("class")).toBe("pane");
    expect(init).toHaveBeenCalledTimes(1);

    el.dispatchEvent(new CustomEvent("sa-error", { detail: { type: "forbidden" } }));
    expect(onError).toHaveBeenCalledWith({ type: "forbidden" });

    app.unmount();
  });
});
