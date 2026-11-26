import { warnOnUnservedElements } from "./contractWarning.js";
import type { EmbedConfig, EmbedViewManifestEntry } from "./generated/contract.js";

export interface EmbedModule {
  init(config: EmbedConfig): void;
  manifest: EmbedViewManifestEntry[];
}

export type Importer = (url: string) => Promise<EmbedModule>;

// Both directives are required: without either, a bundler tries to resolve this runtime URL
// at build time, and the failure shows up in a consumer's build, not in anything here.
const importModule: Importer = (url: string) =>
  import(/* @vite-ignore */ /* webpackIgnore: true */ url) as Promise<EmbedModule>;

const moduleCache = new Map<string, Promise<EmbedModule>>();

/** Test seam only — not part of the public API, do not re-export from index.ts. */
export function resetEmbedModuleCache(): void {
  moduleCache.clear();
}

function embedBundleUrl(deploymentUrl: string): string {
  return `${deploymentUrl.replace(/\/+$/, "")}/embed/v1/embed.js`;
}

function isDevelopment(): boolean {
  // Bundlers replace the literal `process.env.NODE_ENV` but do not define `process`, so a
  // `typeof process` guard is always false in a browser build. Reading it directly lets the
  // replacement happen; the catch covers an unbundled (CDN) load, where `process` is missing.
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

export function loadEmbed(
  deploymentUrl: string,
  importer: Importer = importModule,
): Promise<EmbedModule> {
  const url = embedBundleUrl(deploymentUrl);

  let pending = moduleCache.get(url);
  if (!pending) {
    pending = importer(url).catch((cause: unknown) => {
      // Without this, a transient failure caches a rejected promise forever and every retry
      // just replays the original error instead of re-fetching.
      moduleCache.delete(url);
      throw new Error(`Failed to load embed bundle from ${url}`, { cause });
    });
    moduleCache.set(url, pending);
  }

  return pending;
}

export async function init(config: EmbedConfig, importer?: Importer): Promise<void> {
  const module = await loadEmbed(config.deploymentUrl, importer);
  module.init(config);

  if (
    isDevelopment() &&
    typeof document !== "undefined" &&
    Array.isArray(module.manifest)
  ) {
    warnOnUnservedElements(document, module.manifest, config.deploymentUrl);
  }
}

export async function getManifest(
  deploymentUrl: string,
  importer?: Importer,
): Promise<EmbedViewManifestEntry[]> {
  const module = await loadEmbed(deploymentUrl, importer);
  // module.manifest is typed as EmbedViewManifestEntry[], but an older remote deployment may
  // not export it - returning [] rather than undefined keeps the declared type honest.
  return Array.isArray(module.manifest) ? module.manifest : [];
}
