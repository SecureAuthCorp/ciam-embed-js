import { beforeEach, describe, expect, it, vi } from "vitest";
import { getManifest, init, resetEmbedModuleCache } from "./loader.js";
import type { EmbedModule } from "./loader.js";
import type { EmbedConfig, EmbedViewManifestEntry } from "./generated/contract.js";

beforeEach(() => {
  resetEmbedModuleCache();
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

describe("getManifest", () => {
  it("reads the manifest off the deployment's module", async () => {
    const remote = fakeRemote({
      manifest: [{ tag: "sa-self-service" }] as unknown as EmbedViewManifestEntry[],
    });

    await expect(
      getManifest("https://acme.example.com", () => Promise.resolve(remote)),
    ).resolves.toEqual([{ tag: "sa-self-service" }]);
  });
});
