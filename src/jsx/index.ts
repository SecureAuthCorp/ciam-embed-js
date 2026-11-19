// Opt-in JSX typings for the plain custom-element tags (`<sa-self-service>` etc.).
//
// Importing this module augments the global `JSX.IntrinsicElements`, which serves Vue 3 and
// framework-less `jsx: "preserve"` setups. Framework-agnostic on purpose: `SaEmbedElements`
// already carries HTML global attributes via its own `BaseElementAttributes`, so this file
// needs nothing from React (or any other framework) to be complete. Any React consumer wants
// `./jsx/react` instead; Preact and Solid resolve `JSX` from their own module's namespace,
// never this global one, so they augment that namespace directly (see README).
import type { SaEmbedElements } from "../generated/contract.js";

declare global {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedElements {}
  }
}

export {};
