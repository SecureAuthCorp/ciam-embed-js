import { createElement, forwardRef, useCallback, useEffect, useRef } from "react";
import type { ReactNode, RefCallback } from "react";
import type {
  SaEmbedElements,
  SaErrorDetail,
  SaViewChangedDetail,
} from "../generated/contract.js";

export type EmbedElementProps<T extends keyof SaEmbedElements> = SaEmbedElements[T] & {
  children?: ReactNode;
  onReady?: () => void;
  onError?: (detail: SaErrorDetail) => void;
  onViewChanged?: (detail: SaViewChangedDetail) => void;
};

/**
 * Wraps one contract tag as a React component. The tag renders immediately with no loading
 * gate — custom elements upgrade retroactively once the deployment's bundle defines them, so
 * there's nothing to wait for here. `sa-ready`/`sa-error`/`sa-view-changed` are DOM custom
 * events, not React synthetic events, so they're wired with addEventListener on the element.
 *
 * Uses `forwardRef` rather than a plain function reading `props.ref`: on React 18 a function
 * component never receives `ref` through props at all (React intercepts it and warns), and
 * `peerDependencies` promises `>=18`. `forwardRef` still works on React 19, just deprecated
 * there, so one mechanism covers the whole supported range.
 */
export function createEmbedElement<T extends keyof SaEmbedElements>(tag: T) {
  const EmbedElement = forwardRef<HTMLElement, EmbedElementProps<T>>(function EmbedElement(
    props,
    forwardedRef,
  ) {
    const { children, onReady, onError, onViewChanged, className, ...rest } = props;
    // React only translates `className` to the `class` attribute for custom elements as of
    // React 19 (part of the "full custom elements support" that release shipped); on React 18
    // it sets a literal, useless `className` attribute instead. peerDependencies promises
    // `>=18`, so this is done by hand rather than left to React's own element handling.
    // `className` wins if both are supplied: it's the React-idiomatic prop, and the one our
    // own types (`SaEmbedElements` -> `BaseElementAttributes`) steer consumers toward.
    const domProps = className !== undefined ? { ...rest, class: className } : rest;
    const elementRef = useRef<HTMLElement | null>(null);

    // Latest-ref pattern: read the current callback inside the handler instead of depending
    // the effect on it, so an inline arrow prop (the obvious way to write one) doesn't tear
    // down and rebuild all three listeners on every render.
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
          forwardedRef(node);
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
