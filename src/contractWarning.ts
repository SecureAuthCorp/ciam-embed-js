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
 * Warns, once per tag, about any `sa-*` element on the page that the deployment's manifest
 * doesn't list and that no bundle has registered — otherwise it never upgrades and silently
 * renders nothing, with no other signal why. Only elements present at the time of the call
 * are checked.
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
  const unservedTags = new Set<string>();
  const elements = root.querySelectorAll("*");

  for (let i = 0; i < elements.length; i++) {
    const tag = elements[i]!.tagName.toLowerCase();
    // A registered tag upgrades whatever the manifest says: it may be a deployment element
    // the manifest leaves out, or the host's own `sa-` element.
    if (tag.startsWith("sa-") && !servedTags.has(tag) && !customElements.get(tag)) {
      unservedTags.add(tag);
    }
  }

  for (const tag of unservedTags) {
    warn(unservedElementMessage(tag, manifest, deploymentUrl));
  }
}
