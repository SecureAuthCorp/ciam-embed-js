// Opt-in JSX typings for the plain custom-element tags (`<sa-self-service>` etc.).
//
// Importing this module augments the global `JSX.IntrinsicElements` so the tags typecheck
// when written directly in JSX under React 18, Preact, or Solid — anything that still
// reads the classic global namespace. Framework-agnostic on purpose: `SaEmbedElements`
// already carries HTML global attributes via its own `BaseElementAttributes`, so this file
// needs nothing from React (or any other framework) to be complete. A React 19 consumer,
// whose JSX typing lives on `React.JSX` instead of the global, wants `./jsx/react`.
import type { SaEmbedElements } from "../generated/contract.js";

declare global {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedElements {}
  }
}

export {};
