// Opt-in JSX typings for the plain custom-element tags, for React 19 consumers.
//
// React 19 moved JSX typing off the global `JSX` namespace and onto `React.JSX` (reached,
// in these ambient types, by augmenting the `JSX` namespace nested inside the `react`
// module itself). Importing a React type here is legitimate — only a React 19 consumer
// imports this entry — unlike `./jsx`, which must stay framework-agnostic.
import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { SaEmbedElements } from "../generated/contract.js";

// DetailedHTMLProps, not bare HTMLAttributes: React sources `key` and `ref` from
// ClassAttributes, which only DetailedHTMLProps mixes in.
type SaEmbedReactJsxElements = {
  [Tag in keyof SaEmbedElements]: SaEmbedElements[Tag] &
    DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedReactJsxElements {}
  }
}

export {};
