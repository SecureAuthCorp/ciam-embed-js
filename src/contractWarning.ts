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
    `This deployment predates <${tag}>, so the tag will never upgrade and will render nothing.`
  );
}

/**
 * Warns, once per placed element, about any `sa-*` custom element on the page that the
 * deployment's manifest does not list. A host page can place an element its deployment is
 * too old to serve; the custom element then never upgrades, so it silently renders nothing
 * and throws nothing. This turns that silence into a named warning.
 */
export function warnOnUnservedElements(
  root: ParentNode,
  manifest: EmbedViewManifestEntry[],
  deploymentUrl: string,
  warn: (msg: string) => void = (msg) => console.warn(msg),
): void {
  // A dev-only cosmetic warning must never be able to throw: a remote bundle that doesn't
  // (yet) export `manifest` is typed as `EmbedViewManifestEntry[]` but can actually be
  // `undefined` or malformed at runtime, and `.map` on that would throw from inside a path
  // that already did its real job (`module.init(config)` ran before this is reached).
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
