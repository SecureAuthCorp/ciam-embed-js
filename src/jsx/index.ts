// Opt-in JSX typings for the plain custom-element tags (`<sa-self-service>` etc.), for Vue 3
// and framework-less `jsx: "preserve"` setups — they read the global `JSX.IntrinsicElements`
// augmented here. React consumers want `./jsx/react` instead; never import both in the same
// program, they augment the same namespace with incompatible shapes. Preact and Solid resolve
// `JSX` from their own module's namespace, never this global one (see README).
import type { SaEmbedElements } from "../generated/contract.js";

declare global {
  namespace JSX {
    interface IntrinsicElements extends SaEmbedElements {}
  }
}

export {};
