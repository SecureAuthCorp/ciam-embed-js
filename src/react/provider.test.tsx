import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

beforeEach(() => {
  vi.mocked(init).mockClear();
  vi.mocked(init).mockResolvedValue(undefined);
});

describe("SecureAuthEmbedProvider", () => {
  it("initialises once for one config identity", async () => {
    const config = makeConfig();
    const { rerender } = render(
      <SecureAuthEmbedProvider config={config}>x</SecureAuthEmbedProvider>,
    );
    rerender(<SecureAuthEmbedProvider config={config}>x</SecureAuthEmbedProvider>);

    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));
  });

  it("re-initialises when the config changes", async () => {
    const { rerender } = render(
      <SecureAuthEmbedProvider config={makeConfig()}>x</SecureAuthEmbedProvider>,
    );
    rerender(
      <SecureAuthEmbedProvider config={makeConfig({ tenantId: "other" })}>
        x
      </SecureAuthEmbedProvider>,
    );

    await waitFor(() => expect(init).toHaveBeenCalledTimes(2));
  });

  it("does not re-initialise on a re-render with a fresh-but-equal inline config literal", async () => {
    const { rerender } = render(
      <SecureAuthEmbedProvider config={makeConfig()}>x</SecureAuthEmbedProvider>,
    );
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));

    rerender(
      <SecureAuthEmbedProvider config={makeConfig()}>x</SecureAuthEmbedProvider>,
    );

    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));
  });

  it("does not re-initialise when equal config values arrive in a different key order", async () => {
    const { rerender } = render(
      <SecureAuthEmbedProvider
        config={makeConfig({ sections: { "sa-self-service": { a: true, b: false } } })}
      >
        x
      </SecureAuthEmbedProvider>,
    );
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));

    rerender(
      <SecureAuthEmbedProvider
        config={{
          sections: { "sa-self-service": { b: false, a: true } },
          serverId: "server-1",
          tenantId: "tenant-1",
          deploymentUrl: "https://acp.example.com",
          tokenProvider: () => "token",
        }}
      >
        x
      </SecureAuthEmbedProvider>,
    );

    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));
  });

  it("does not re-initialise on a changed tokenProvider identity alone, but calls the newest one", async () => {
    const first = vi.fn().mockReturnValue("first-token");
    const second = vi.fn().mockReturnValue("second-token");
    const { rerender } = render(
      <SecureAuthEmbedProvider config={makeConfig({ tokenProvider: first })}>
        x
      </SecureAuthEmbedProvider>,
    );
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));

    rerender(
      <SecureAuthEmbedProvider config={makeConfig({ tokenProvider: second })}>
        x
      </SecureAuthEmbedProvider>,
    );

    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));

    const remoteTokenProvider = vi.mocked(init).mock.calls[0][0].tokenProvider;
    expect(remoteTokenProvider()).toBe("second-token");
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it("renders children without waiting for init — elements upgrade retroactively", () => {
    render(
      <SecureAuthEmbedProvider config={makeConfig()}>
        <span>child</span>
      </SecureAuthEmbedProvider>,
    );

    expect(screen.getByText("child")).toBeInTheDocument();
  });

  it("surfaces a failed init instead of swallowing it", async () => {
    vi.mocked(init).mockRejectedValueOnce(new Error("boom"));
    const onError = vi.fn();

    render(
      <SecureAuthEmbedProvider config={makeConfig()} onError={onError}>
        x
      </SecureAuthEmbedProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
  });

  it("logs a failed init when no onError is given", async () => {
    const error = new Error("boom");
    vi.mocked(init).mockRejectedValueOnce(error);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(<SecureAuthEmbedProvider config={makeConfig()}>x</SecureAuthEmbedProvider>);

    await waitFor(() => expect(errorSpy).toHaveBeenCalledWith(error));
    errorSpy.mockRestore();
  });

  it("does not report a failed init after unmount", async () => {
    let reject!: (error: unknown) => void;
    vi.mocked(init).mockReturnValueOnce(
      new Promise<void>((_, rej) => {
        reject = rej;
      }),
    );
    const onError = vi.fn();

    const { unmount } = render(
      <SecureAuthEmbedProvider config={makeConfig()} onError={onError}>
        x
      </SecureAuthEmbedProvider>,
    );
    await waitFor(() => expect(init).toHaveBeenCalledTimes(1));

    unmount();
    reject(new Error("boom"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onError).not.toHaveBeenCalled();
  });
});
