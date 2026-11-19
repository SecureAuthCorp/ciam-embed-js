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
    const { children, onReady, onError, onViewChanged, ...domProps } = props;
    const elementRef = useRef<HTMLElement | null>(null);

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

      const handleReady = () => onReady?.();
      const handleError = (event: Event) => {
        onError?.((event as CustomEvent<SaErrorDetail>).detail);
      };
      const handleViewChanged = (event: Event) => {
        onViewChanged?.((event as CustomEvent<SaViewChangedDetail>).detail);
      };

      el.addEventListener("sa-ready", handleReady);
      el.addEventListener("sa-error", handleError);
      el.addEventListener("sa-view-changed", handleViewChanged);

      return () => {
        el.removeEventListener("sa-ready", handleReady);
        el.removeEventListener("sa-error", handleError);
        el.removeEventListener("sa-view-changed", handleViewChanged);
      };
    }, [onReady, onError, onViewChanged]);

    return createElement(tag, { ...domProps, ref: setRef }, children);
  });

  EmbedElement.displayName = tag;

  return EmbedElement;
}
