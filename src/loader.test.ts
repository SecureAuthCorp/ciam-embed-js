import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getManifest, init, resetEmbedModuleCache } from "./loader.js";
import type { EmbedModule } from "./loader.js";
import type { EmbedConfig, EmbedViewManifestEntry } from "./generated/contract.js";

beforeEach(() => {
  resetEmbedModuleCache();
  document.body.innerHTML = "";
});

const config: EmbedConfig = {
  deploymentUrl: "https://acme.example.com",
  tenantId: "tenant-1",
  serverId: "server-1",
  tokenProvider: () => "token",
};

function fakeRemote(overrides: Partial<EmbedModule> = {}): EmbedModule {
  return {
    init: vi.fn(),
    manifest: [],
    ...overrides,
  } as EmbedModule;
}

describe("init", () => {
  it("loads the remote module once for concurrent init calls, and calls its init each time", async () => {
    const remote = fakeRemote();
    const importer = vi.fn().mockResolvedValue(remote);

    await Promise.all([init(config, importer), init(config, importer)]);

    expect(importer).toHaveBeenCalledTimes(1);
    expect(remote.init).toHaveBeenCalledTimes(2);
  });

  it("requests the embed bundle under the deployment URL", async () => {
    const importer = vi.fn().mockResolvedValue(fakeRemote());

    await init({ ...config, deploymentUrl: "https://acme.example.com" }, importer);

    expect(importer).toHaveBeenCalledWith("https://acme.example.com/embed/v1/embed.js");
  });

  it("treats a trailing slash as the same deployment", async () => {
    const importer = vi.fn().mockResolvedValue(fakeRemote());

    await init({ ...config, deploymentUrl: "https://acme.example.com/" }, importer);
    await init({ ...config, deploymentUrl: "https://acme.example.com" }, importer);

    expect(importer).toHaveBeenCalledTimes(1);
    expect(importer).toHaveBeenCalledWith("https://acme.example.com/embed/v1/embed.js");
  });

  it("caches per deployment, not globally", async () => {
    const importer = vi.fn().mockResolvedValue(fakeRemote());

    await init({ ...config, deploymentUrl: "https://a.example.com" }, importer);
    await init({ ...config, deploymentUrl: "https://b.example.com" }, importer);

    expect(importer).toHaveBeenCalledTimes(2);
  });

  it("rejects with the URL when the bundle cannot be loaded", async () => {
    const importer = vi.fn().mockRejectedValue(new Error("404"));

    await expect(init(config, importer)).rejects.toThrow(
      "https://acme.example.com/embed/v1/embed.js",
    );
  });

  it.each(["", "acme.example.com", "/relative", "data:text/javascript,export{}"])(
    "rejects %j as a deploymentUrl without importing anything",
    async (deploymentUrl) => {
      const importer = vi.fn();

      await expect(init({ ...config, deploymentUrl }, importer)).rejects.toThrow(
        "deploymentUrl must be an absolute http(s) URL",
      );
      expect(importer).not.toHaveBeenCalled();
    },
  );

  it("retries a failed load instead of caching the failure", async () => {
    const importer = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(fakeRemote());

    await expect(init(config, importer)).rejects.toThrow();
    await expect(init(config, importer)).resolves.toBeUndefined();
    expect(importer).toHaveBeenCalledTimes(2);
  });
});

describe("init — dev-only contract warning", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    vi.restoreAllMocks();
  });

  it("warns when a placed element is not served by the deployment", async () => {
    process.env.NODE_ENV = "development";
    document.body.innerHTML = "<sa-self-service-applications></sa-self-service-applications>";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const remote = fakeRemote({
      manifest: [{ tag: "sa-self-service" }] as unknown as EmbedViewManifestEntry[],
    });
    const importer = vi.fn().mockResolvedValue(remote);

    await init(config, importer);

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const [message] = warnSpy.mock.calls[0] as [string];
    expect(message).toContain("sa-self-service-applications");
    expect(message).toContain(config.deploymentUrl);
  });

  it("does not warn in production", async () => {
    process.env.NODE_ENV = "production";
    document.body.innerHTML = "<sa-self-service-applications></sa-self-service-applications>";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const remote = fakeRemote({
      manifest: [{ tag: "sa-self-service" }] as unknown as EmbedViewManifestEntry[],
    });
    const importer = vi.fn().mockResolvedValue(remote);

    await init(config, importer);

    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("does not reject init() when the remote module has no manifest", async () => {
    process.env.NODE_ENV = "development";
    document.body.innerHTML = "<sa-self-service-applications></sa-self-service-applications>";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    // A bundle stub missing `manifest` entirely — the shape an older or hand-rolled
    // deployment could actually serve, despite `EmbedModule` typing it as required.
    const remote = { init: vi.fn() } as unknown as EmbedModule;
    const importer = vi.fn().mockResolvedValue(remote);

    await expect(init(config, importer)).resolves.toBeUndefined();

    expect(remote.init).toHaveBeenCalledTimes(1);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("resolves without touching process when process is undefined", async () => {
    document.body.innerHTML = "<sa-self-service-applications></sa-self-service-applications>";
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const remote = fakeRemote({
      manifest: [{ tag: "sa-self-service" }] as unknown as EmbedViewManifestEntry[],
    });
    const importer = vi.fn().mockResolvedValue(remote);

    vi.stubGlobal("process", undefined);
    try {
      await expect(init(config, importer)).resolves.toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }

    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("getManifest", () => {
  it("reads the manifest off the deployment's module", async () => {
    const remote = fakeRemote({
      manifest: [{ tag: "sa-self-service" }] as unknown as EmbedViewManifestEntry[],
    });

    await expect(
      getManifest("https://acme.example.com", () => Promise.resolve(remote)),
    ).resolves.toEqual([{ tag: "sa-self-service" }]);
  });

  it("returns an empty array, not undefined, when the module has no manifest", async () => {
    const remote = { init: vi.fn() } as unknown as EmbedModule;

    await expect(
      getManifest("https://acme.example.com", () => Promise.resolve(remote)),
    ).resolves.toEqual([]);
  });
});
