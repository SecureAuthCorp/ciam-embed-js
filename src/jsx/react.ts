// Opt-in JSX typings for React consumers of the plain custom-element tags; `./jsx` is the
// framework-agnostic entry for everyone else (Vue, Preact, Solid, etc.) — never import both
// in the same program, they augment the same `IntrinsicElements` with incompatible shapes.
//
// React 19 moved JSX typing onto `React.JSX`; React 18's checker still reads the classic
// global `JSX` namespace. This file augments both so it works on either major.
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
