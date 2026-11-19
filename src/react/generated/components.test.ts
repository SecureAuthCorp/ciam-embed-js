import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { generateComponentsSource, toComponentName } from "../../../scripts/generate-components.mjs";
import * as components from "./components.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const contract = JSON.parse(
  readFileSync(resolve(__dirname, "../../generated/contract.json"), "utf8"),
) as { views: { tag: string }[] };

describe("generated react components", () => {
  it("has a component for every view the contract publishes", () => {
    const tags = contract.views.map((v) => v.tag);
    const exported = Object.keys(components);

    expect(exported.sort()).toEqual(tags.map(toComponentName).sort());
  });

  it("matches the committed generated file byte for byte", () => {
    const committed = readFileSync(resolve(__dirname, "./components.tsx"), "utf8");

    expect(generateComponentsSource(contract)).toBe(committed);
  });
});
