import type { EmbedViewManifestEntry } from "./generated/contract.js";

function unservedElementMessage(
  tag: string,
  manifest: EmbedViewManifestEntry[],
  deploymentUrl: string,
): string {
  const count = manifest.length;
  return (
    `[@secureauthcorp/embed-js] ${deploymentUrl}: <${tag}> was found on the page, but this ` +
    `deployment does not define it (it serves ${count} embeddable element${count === 1 ? "" : "s"}). ` +
    `The tag will never upgrade and will render nothing.`
  );
}

/**
 * Warns, once per placed element, about any `sa-*` element the deployment's manifest doesn't
 * list — otherwise it never upgrades and silently renders nothing, with no other signal why.
 */
export function warnOnUnservedElements(
  root: ParentNode,
  manifest: EmbedViewManifestEntry[],
  deploymentUrl: string,
  warn: (msg: string) => void = (msg) => console.warn(msg),
): void {
  // manifest is typed as EmbedViewManifestEntry[], but an older remote bundle may not export
  // it; this dev-only cosmetic warning must never throw on that, since init() already ran.
  if (!Array.isArray(manifest)) {
    return;
  }

  const servedTags = new Set(manifest.map((entry) => entry.tag));
  const elements = root.querySelectorAll("*");

  for (let i = 0; i < elements.length; i++) {
    const tag = elements[i]!.tagName.toLowerCase();
    if (!tag.startsWith("sa-") || servedTags.has(tag)) {
      continue;
    }
    warn(unservedElementMessage(tag, manifest, deploymentUrl));
  }
}
