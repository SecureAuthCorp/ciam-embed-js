#!/usr/bin/env node
// Generates src/react/generated/components.tsx from src/generated/contract.json: one typed
// React component per view the contract publishes. Internal views never reach this script —
// the contract generator has already excluded them by the time it reads contract.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONTRACT_PATH = resolve(__dirname, "../src/generated/contract.json");
const OUTPUT_PATH = resolve(__dirname, "../src/react/generated/components.tsx");

/** `sa-self-service-profile` -> `SaSelfServiceProfile` */
export function toComponentName(tag) {
  return tag
    .split("-")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join("");
}

export function generateComponentsSource(contract) {
  const exports = contract.views
    .map((view) => `export const ${toComponentName(view.tag)} = createEmbedElement("${view.tag}");`)
    .join("\n");

  return (
    `// Generated — do not edit. Regenerate with \`node scripts/generate-components.mjs\`.\n` +
    `import { createEmbedElement } from "../createEmbedElement.js";\n` +
    `\n${exports}\n`
  );
}

function main() {
  const contract = JSON.parse(readFileSync(CONTRACT_PATH, "utf8"));
  writeFileSync(OUTPUT_PATH, generateComponentsSource(contract));
  console.log(`Generated ${OUTPUT_PATH}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
