import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import type { App, Ref } from "vue";
import { init } from "../loader.js";
import type { EmbedConfig } from "../generated/contract.js";
import { SecureAuthEmbedProvider } from "./provider.js";

vi.mock("../loader.js", () => ({
  init: vi.fn().mockResolvedValue(undefined),
}));

function makeConfig(overrides: Partial<EmbedConfig> = {}): EmbedConfig {
  return {
    deploymentUrl: "https://acp.example.com",
    tenantId: "tenant-1",
    serverId: "server-1",
    tokenProvider: () => "token",
    ...overrides,
  };
}

let app: App | undefined;
let host: HTMLElement;

function mount(props: Ref<Record<string, unknown>>, key?: Ref<string>) {
  host = document.createElement("div");
  document.body.append(host);
  app = createApp({
    render: () =>
      h(SecureAuthEmbedProvider, { ...props.value, key: key?.value } as never, {
        default: () => h("span", "child"),
      }),
  });
  app.mount(host);
}

async function flush() {
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

beforeEach(() => {
  vi.mocked(init).mockClear();
  vi.mocked(init).mockResolvedValue(undefined);
});

afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
});

describe("SecureAuthEmbedProvider (vue)", () => {
  it("initialises once for one config identity", async () => {
    const config = makeConfig();
    const props = ref<Record<string, unknown>>({ config });
    mount(props);
    props.value = { config };
    await flush();

    expect(init).toHaveBeenCalledTimes(1);
  });

  it("re-initialises when the config changes", async () => {
    const props = ref<Record<string, unknown>>({ config: makeConfig() });
    mount(props);
    await flush();

    props.value = { config: makeConfig({ tenantId: "other" }) };
    await flush();

    expect(init).toHaveBeenCalledTimes(2);
    expect(vi.mocked(init).mock.calls[1][0].tenantId).toBe("other");
  });

  it("does not re-initialise on a fresh-but-equal config", async () => {
    const props = ref<Record<string, unknown>>({ config: makeConfig() });
    mount(props);
    await flush();

    props.value = { config: makeConfig() };
    await flush();

    expect(init).toHaveBeenCalledTimes(1);
  });

  it("does not re-initialise when equal config values arrive in a different key order", async () => {
    const props = ref<Record<string, unknown>>({
      config: makeConfig({ sections: { "sa-self-service": { a: true, b: false } } }),
    });
    mount(props);
    await flush();

    props.value = {
      config: {
        sections: { "sa-self-service": { b: false, a: true } },
        serverId: "server-1",
        tenantId: "tenant-1",
        deploymentUrl: "https://acp.example.com",
        tokenProvider: () => "token",
      },
    };
    await flush();

    expect(init).toHaveBeenCalledTimes(1);
  });

  it("does not re-initialise on a changed tokenProvider identity alone, but calls the newest one", async () => {
    const first = vi.fn().mockReturnValue("first-token");
    const second = vi.fn().mockReturnValue("second-token");
    const props = ref<Record<string, unknown>>({ config: makeConfig({ tokenProvider: first }) });
    mount(props);
    await flush();

    props.value = { config: makeConfig({ tokenProvider: second }) };
    await flush();

    expect(init).toHaveBeenCalledTimes(1);
    const remoteTokenProvider = vi.mocked(init).mock.calls[0][0].tokenProvider;
    expect(remoteTokenProvider()).toBe("second-token");
    expect(first).not.toHaveBeenCalled();
  });

  it("renders slot content without waiting for init", () => {
    vi.mocked(init).mockReturnValue(new Promise(() => {}));
    mount(ref({ config: makeConfig() }));

    expect(host.querySelector("span")?.textContent).toBe("child");
  });

  it("routes a failed init to @error", async () => {
    const error = new Error("boom");
    vi.mocked(init).mockRejectedValueOnce(error);
    const onError = vi.fn();
    mount(ref({ config: makeConfig(), onError }));
    await flush();

    expect(onError).toHaveBeenCalledWith(error);
  });

  it("logs a failed init with console.error when no @error is bound", async () => {
    const error = new Error("boom");
    vi.mocked(init).mockRejectedValueOnce(error);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mount(ref({ config: makeConfig() }));
      await flush();

      expect(errorSpy).toHaveBeenCalledWith(error);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("stays silent when unmounted before init rejects", async () => {
    let reject!: (error: unknown) => void;
    vi.mocked(init).mockReturnValueOnce(
      new Promise((_, r) => {
        reject = r;
      }),
    );
    const onError = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mount(ref({ config: makeConfig(), onError }));
      await flush();
      app!.unmount();
      app = undefined;

      reject(new Error("late"));
      await flush();

      expect(onError).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("re-initialises when remounted with a new :key", async () => {
    const key = ref("user-1");
    mount(ref({ config: makeConfig() }), key);
    await flush();

    key.value = "user-2";
    await flush();

    expect(init).toHaveBeenCalledTimes(2);
  });
});
