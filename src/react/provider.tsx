import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { init } from "../loader.js";
import type { EmbedConfig } from "../generated/contract.js";

function sortKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

export interface SecureAuthEmbedProviderProps {
  config: EmbedConfig;
  children?: ReactNode;
  /** Called when `init` rejects. Without it, the failure is logged with `console.error`. */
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
 * session's data. Give the provider a `key` that changes with the identity (e.g.
 * `key={userId}`) to force a remount — that is how to switch identity safely. Switching
 * `deploymentUrl` within one page load is not supported: custom elements are registered
 * page-wide, so a second deployment's bundle cannot redefine the tags the first one did.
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

  // Config has no stable identity of its own (an inline literal is a natural way to pass
  // it), so the effect keys on a serialisation of its non-function values instead. Keys are
  // sorted so that the same values built in a different order don't re-initialise.
  const configKey = JSON.stringify(rest, sortKeys);

  useEffect(() => {
    let cancelled = false;
    init({ ...rest, tokenProvider: stableTokenProviderRef.current }).catch(
      (error: unknown) => {
        if (cancelled) return;
        if (onErrorRef.current) {
          onErrorRef.current(error);
        } else {
          console.error(error);
        }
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
