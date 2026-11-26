import { createElement, forwardRef, useCallback, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode, Ref, RefCallback } from "react";
import type {
  SaEmbedElements,
  SaErrorDetail,
  SaViewChangedDetail,
} from "../generated/contract.js";

// `style` is narrowed from the contract's `string | Record<string, string | number>` to
// React's `CSSProperties`: a string compiles against the contract type but React throws at
// render time on both 18 and 19 and applies no style. Narrowing catches it at compile time.
export type EmbedElementProps<T extends keyof SaEmbedElements> = Omit<
  SaEmbedElements[T],
  "style"
> & {
  style?: CSSProperties;
  children?: ReactNode;
  onReady?: () => void;
  onError?: (detail: SaErrorDetail) => void;
  onViewChanged?: (detail: SaViewChangedDetail) => void;
};

/**
 * Wraps one contract tag as a React component. `sa-ready`/`sa-error`/`sa-view-changed` are
 * DOM custom events, not React synthetic ones, so they're wired with addEventListener.
 *
 * Uses `forwardRef` rather than reading `props.ref`: on React 18 a function component never
 * receives `ref` through props (React intercepts it and warns), and `peerDependencies`
 * promises `>=18`. `forwardRef` still works (deprecated) on React 19.
 *
 * The render function's parameter is annotated directly rather than passed as `forwardRef`'s
 * own explicit type argument (`forwardRef<HTMLElement, EmbedElementProps<T>>`): with the
 * generic `T` unresolved, that form fails to collapse `PropsWithoutRef<EmbedElementProps<T>>`
 * back to a plain object, so every prop below reads as not existing on the result. Annotating
 * the parameter instead sidesteps `PropsWithoutRef` entirely.
 */
export function createEmbedElement<T extends keyof SaEmbedElements>(tag: T) {
  const EmbedElement = forwardRef(function EmbedElement(
    props: EmbedElementProps<T>,
    forwardedRef: Ref<HTMLElement>,
  ) {
    const { children, onReady, onError, onViewChanged, className, hidden, ...rest } = props;
    // React only translates `className` to the `class` attribute for custom elements as of
    // React 19; on React 18 it sets a literal, useless `className` attribute instead, and
    // peerDependencies promises `>=18`, so this is done by hand. `className` wins if both
    // are supplied, since it's the prop our own types steer consumers toward.
    // `hidden` is handled by hand too: on a custom (dash) element, React 18 serializes
    // `hidden={false}` as the literal attribute `hidden="false"`, which HTML treats as
    // present (true) for any value; React 19 omits the attribute instead. Passing `undefined`
    // for `false` means "no attribute" on both majors.
    const domProps = {
      ...rest,
      ...(className !== undefined ? { class: className } : {}),
      hidden: hidden ? true : undefined,
    };
    const elementRef = useRef<HTMLElement | null>(null);

    // Latest-ref pattern: avoids tearing down and rebuilding all three listeners on every
    // render when the caller passes an inline arrow as a callback prop.
    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    const onViewChangedRef = useRef(onViewChanged);
    onViewChangedRef.current = onViewChanged;

    const setRef = useCallback<RefCallback<HTMLElement>>(
      (node) => {
        elementRef.current = node;
        if (typeof forwardedRef === "function") {
          // React 19 runs a returned cleanup instead of calling the ref with null; dropping it
          // here would skip the caller's cleanup entirely.
          const cleanup = forwardedRef(node);
          return typeof cleanup === "function" ? cleanup : undefined;
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    useEffect(() => {
      const el = elementRef.current;
      if (!el) {
        return;
      }

      const handleReady = () => onReadyRef.current?.();
      const handleError = (event: Event) => {
        onErrorRef.current?.((event as CustomEvent<SaErrorDetail>).detail);
      };
      const handleViewChanged = (event: Event) => {
        onViewChangedRef.current?.((event as CustomEvent<SaViewChangedDetail>).detail);
      };

      el.addEventListener("sa-ready", handleReady);
      el.addEventListener("sa-error", handleError);
      el.addEventListener("sa-view-changed", handleViewChanged);

      return () => {
        el.removeEventListener("sa-ready", handleReady);
        el.removeEventListener("sa-error", handleError);
        el.removeEventListener("sa-view-changed", handleViewChanged);
      };
    }, []);

    return createElement(tag, { ...domProps, ref: setRef }, children);
  });

  EmbedElement.displayName = tag;

  return EmbedElement;
}
