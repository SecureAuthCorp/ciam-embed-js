#!/usr/bin/env node
// Generates src/react/generated/components.tsx and src/vue/generated/components.ts from
// src/generated/contract.json: one typed component per view in contract.json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONTRACT_PATH = resolve(__dirname, "../src/generated/contract.json");
const REACT_OUTPUT_PATH = resolve(__dirname, "../src/react/generated/components.tsx");
const VUE_OUTPUT_PATH = resolve(__dirname, "../src/vue/generated/components.ts");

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
  // Both factories are named createEmbedElement and sit one level up, so one source fits both.
  const source = generateComponentsSource(contract);
  writeFileSync(REACT_OUTPUT_PATH, source);
  writeFileSync(VUE_OUTPUT_PATH, source);
  console.log(`Generated ${REACT_OUTPUT_PATH} and ${VUE_OUTPUT_PATH}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
