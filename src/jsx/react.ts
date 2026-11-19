// Opt-in JSX typings for the plain custom-element tags, for React consumers.
//
// React 19 moved JSX typing off the global `JSX` namespace and onto `React.JSX` (reached,
// in these ambient types, by augmenting the `JSX` namespace nested inside the `react`
// module itself); React 18's checker still reads the classic global namespace instead.
// This file augments both, so it is correct on either major version — divide the two
// `./jsx*` entries by framework, not by React version. Importing a React type here is
// legitimate: only a consumer who wants React-flavoured JSX typing imports this entry,
// unlike `./jsx`, which must stay framework-agnostic for Preact/Solid/etc.
import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { SaEmbedElements } from "../generated/contract.js";

// DetailedHTMLProps, not bare HTMLAttributes: React sources `key` and `ref` from
// ClassAttributes, which only DetailedHTMLProps mixes in.
type SaEmbedReactJsxElements = {
  [Tag in keyof SaEmbedElements]: SaEmbedElements[Tag] &
    DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
};

declare global {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedReactJsxElements {}
  }
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedReactJsxElements {}
  }
}

export {};
