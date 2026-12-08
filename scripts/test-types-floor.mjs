#!/usr/bin/env node
// Typechecks test/fixtures/types-floor against this package as it ships: the tarball from
// `npm pack`, installed without saving, so the fixture's lockfile never pins a build. A link
// install would resolve `react` from this repo's own node_modules (@types/react 19) instead
// of the fixture's, and pass on types no floor consumer has.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = resolve(root, "test/fixtures/types-floor");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(cmd, args, cwd) {
  execFileSync(cmd, args, { cwd, stdio: ["ignore", "pipe", "inherit"] });
}

run(npm, ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], fixture);

// Built separately rather than through prepack, whose output would land in pack's JSON.
run(npm, ["run", "build"], root);
const [{ filename }] = JSON.parse(
  execFileSync(
    npm,
    ["pack", "--json", "--ignore-scripts", "--pack-destination", fixture],
    {
      cwd: root,
      stdio: ["ignore", "pipe", "inherit"],
    },
  ).toString(),
);
const tarball = resolve(fixture, filename);

try {
  run(
    npm,
    ["install", "--no-save", "--ignore-scripts", "--no-audit", "--no-fund", tarball],
    fixture,
  );
} finally {
  rmSync(tarball, { force: true });
}

const tsc = resolve(fixture, "node_modules/.bin/tsc");
// The Vue check is its own program: Vue 3.3 still declares a global JSX namespace, which
// clashes with React's in one program the way no single-framework app ever sees.
for (const project of [
  "tsconfig.bundler.json",
  "tsconfig.node16.json",
  "tsconfig.vue.bundler.json",
  "tsconfig.vue.node16.json",
]) {
  execFileSync(tsc, ["-p", project], { cwd: fixture, stdio: "inherit" });
}
