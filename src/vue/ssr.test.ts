/** @vitest-environment node */
import { describe, expect, it, vi } from "vitest";
import { init } from "../loader.js";

vi.mock("../loader.js", () => ({
  init: vi.fn().mockResolvedValue(undefined),
}));

describe("vue entry — SSR", () => {
  it("renders the provider and a component on the server without calling init", async () => {
    const { SaSelfService, SecureAuthEmbedProvider } = await import("./index.js");
    const { createSSRApp, h } = await import("vue");
    const { renderToString } = await import("vue/server-renderer");
    const config = {
      deploymentUrl: "https://acp.example.com",
      tenantId: "tenant-1",
      serverId: "server-1",
      tokenProvider: () => "token",
    };

    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(SecureAuthEmbedProvider, { config }, () => h(SaSelfService, { view: "profile" })),
      }),
    );

    expect(html).toContain("<sa-self-service");
    expect(html).toContain('view="profile"');
    expect(init).not.toHaveBeenCalled();
  });
});
