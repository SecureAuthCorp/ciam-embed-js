import { defineComponent, h } from "vue";
import type { DefineComponent, StyleValue, VNode } from "vue";
import type {
  SaEmbedElements,
  SaErrorDetail,
  SaViewChangedDetail,
} from "../generated/contract.js";

// The contract types `class` as a string for plain tags; Vue normalizes arrays and objects
// for components, so the wrapper accepts what Vue accepts. `className` is a React alias.
export type EmbedElementProps<T extends keyof SaEmbedElements> = Omit<
  SaEmbedElements[T],
  "class" | "className" | "style"
> & {
  class?: string | Record<string, unknown> | unknown[];
  style?: StyleValue;
};

// Templates bind these as `@ready`, `@error` and `@view-changed`.
export type EmbedElementListeners = {
  onReady?: () => void;
  onError?: (detail: SaErrorDetail) => void;
  onViewChanged?: (detail: SaViewChangedDetail) => void;
};

// Spelled with DefineComponent's first type argument only: the inferred type would emit
// Vue 3.5's full DefineComponent signature, which Vue 3.3 consumers can't resolve.
export type EmbedElementComponent<T extends keyof SaEmbedElements> = DefineComponent<
  EmbedElementProps<T> & EmbedElementListeners
>;

/**
 * Wraps one contract tag as a Vue component. No runtime props are declared: every
 * attribute falls through to the element, which is the component's only root. The emits
 * are declared so `onError` doesn't fall through as a native `error` listener.
 */
export function createEmbedElement<T extends keyof SaEmbedElements>(
  tag: T,
): EmbedElementComponent<T> {
  const component = defineComponent({
    name: tag,
    emits: ["ready", "error", "viewChanged"],
    setup(_props, { emit, slots }) {
      const handleReady = () => emit("ready");
      const handleError = (event: Event) =>
        emit("error", (event as CustomEvent<SaErrorDetail>).detail);
      const handleViewChanged = (event: Event) =>
        emit("viewChanged", (event as CustomEvent<SaViewChangedDetail>).detail);

      // Element vnode hooks, not onMounted: they run before insertion, and a pending <Suspense>
      // defers onMounted and refs but not these.
      const listen = ({ el }: VNode) => {
        const element = el as HTMLElement;
        element.addEventListener("sa-ready", handleReady);
        element.addEventListener("sa-error", handleError);
        element.addEventListener("sa-view-changed", handleViewChanged);
      };
      const unlisten = ({ el }: VNode) => {
        const element = el as HTMLElement;
        element.removeEventListener("sa-ready", handleReady);
        element.removeEventListener("sa-error", handleError);
        element.removeEventListener("sa-view-changed", handleViewChanged);
      };

      return () =>
        h(tag, { onVnodeBeforeMount: listen, onVnodeBeforeUnmount: unlisten }, slots.default?.());
    },
  });

  return component as unknown as EmbedElementComponent<T>;
}
