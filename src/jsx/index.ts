// Opt-in JSX typings for the plain custom-element tags (`<sa-self-service>` etc.).
//
// Importing this module augments the global `JSX.IntrinsicElements` (React 18, Preact,
// Solid) and `React.JSX.IntrinsicElements` (React 19, which moved JSX typing off the
// global namespace) so the tags typecheck when written directly in JSX, without pulling
// either augmentation into consumers who never import this entry.
import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { SaEmbedElements } from "../generated/contract.js";

// DetailedHTMLProps, not bare HTMLAttributes: React sources `key` and `ref` from
// ClassAttributes, which only DetailedHTMLProps mixes in.
type SaEmbedJsxElements = {
  [Tag in keyof SaEmbedElements]: SaEmbedElements[Tag] &
    DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
};

declare global {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedJsxElements {}
  }
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedJsxElements {}
  }
}

export {};
