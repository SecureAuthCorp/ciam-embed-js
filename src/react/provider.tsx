import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { init } from "../loader.js";
import type { EmbedConfig } from "../generated/contract.js";

export interface SecureAuthEmbedProviderProps {
  config: EmbedConfig;
  children?: ReactNode;
  /** Called when `init` rejects — otherwise a failed load would be a silent unhandled rejection. */
  onError?: (error: unknown) => void;
}

/**
 * Not a suspense boundary: children render immediately and upgrade in place once `init`
 * resolves and defines the custom elements. Re-runs `init` when the config's *values*
 * change, not when a fresh-but-equal object literal is passed in — an inline literal is
 * the natural way to write this, so re-initialising on identity alone would re-init on
 * every render of the host component. `config.tokenProvider` is reached through a stable
 * wrapper and never factors into that comparison, so swapping only the token source
 * doesn't force a re-init either — and since the underlying bundle requests a token once
 * and reuses it until a request fails authorisation, if the signed-in person changes
 * while this component stays mounted, the elements can keep showing the previous
 * session's data. Give the provider a `key` that changes with the identity or the
 * `deploymentUrl` (e.g. `key={userId}`) to force a remount — that is how to switch either safely.
 */
export function SecureAuthEmbedProvider(props: SecureAuthEmbedProviderProps) {
  const { config, children, onError } = props;
  const { tokenProvider, ...rest } = config;

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const tokenProviderRef = useRef(tokenProvider);
  tokenProviderRef.current = tokenProvider;

  // One stable identity for the lifetime of the component — the remote always gets this
  // same function, which delegates to whatever `tokenProvider` the latest render supplied.
  const stableTokenProviderRef = useRef<EmbedConfig["tokenProvider"]>(() =>
    tokenProviderRef.current(),
  );

  // Config has no stable identity of its own (the README's primary example is an inline
  // literal), so the effect keys on a serialisation of its non-function values instead.
  const configKey = JSON.stringify(rest);

  useEffect(() => {
    let cancelled = false;
    init({ ...rest, tokenProvider: stableTokenProviderRef.current }).catch(
      (error: unknown) => {
        if (!cancelled) onErrorRef.current?.(error);
      },
    );
    return () => {
      cancelled = true;
    };
    // Deliberately keyed on configKey alone: it already tracks every value in `rest`, and
    // the token provider ref is stable for the component's lifetime.
  }, [configKey]);

  return children;
}
