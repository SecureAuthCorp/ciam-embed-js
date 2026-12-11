import type { EmbedConfig } from "./generated/contract.js";

function sortKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/**
 * Config has no stable identity of its own (an inline literal is a natural way to pass it),
 * so the providers compare a serialisation of its non-function values instead. Keys are
 * sorted so that the same values built in a different order compare equal.
 */
export function configKey(config: Omit<EmbedConfig, "tokenProvider">): string {
  return JSON.stringify(config, sortKeys);
}
