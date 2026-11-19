import { warnOnUnservedElements } from "./contractWarning.js";
import type { EmbedConfig, EmbedViewManifestEntry } from "./generated/contract.js";

export interface EmbedModule {
  init(config: EmbedConfig): void;
  manifest: EmbedViewManifestEntry[];
}

export type Importer = (url: string) => Promise<EmbedModule>;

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

export function loadEmbed(
  deploymentUrl: string,
  importer: Importer = importModule,
): Promise<EmbedModule> {
  const url = embedBundleUrl(deploymentUrl);

  let pending = moduleCache.get(url);
  if (!pending) {
    pending = importer(url).catch((cause: unknown) => {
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
    typeof process !== "undefined" &&
    process.env.NODE_ENV !== "production" &&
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
  // `module.manifest` is typed as `EmbedViewManifestEntry[]`, but the module comes from a
  // remote bundle this package does not control — an older deployment may not export it at
  // all. Returning `[]` rather than `undefined` keeps the declared return type honest for
  // every caller, not just the dev-only warning above.
  return Array.isArray(module.manifest) ? module.manifest : [];
}
