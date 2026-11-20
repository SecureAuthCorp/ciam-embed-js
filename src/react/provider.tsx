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
 * resolves and defines the custom elements. Re-runs `init` whenever `config` changes
 * identity, so pass a stable reference rather than a new object literal each render.
 */
export function SecureAuthEmbedProvider(props: SecureAuthEmbedProviderProps) {
  const { config, children, onError } = props;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    init(config).catch((error: unknown) => {
      onErrorRef.current?.(error);
    });
  }, [config]);

  return children;
}
