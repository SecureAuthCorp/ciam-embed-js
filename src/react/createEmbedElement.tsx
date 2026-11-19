import { createElement, forwardRef, useCallback, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode, Ref, RefCallback } from "react";
import type {
  SaEmbedElements,
  SaErrorDetail,
  SaViewChangedDetail,
} from "../generated/contract.js";

// `style` is narrowed from the generated contract's `string | Record<string, string | number>`
// to React's own `CSSProperties`: a string compiles against the contract type but React throws
// "The 'style' prop expects a mapping from style properties to values, not a string" at render
// time on both React 18 and 19, and no style applies. Narrowing the type (rather than
// transforming a string at runtime, the way `class`/`className` is handled below) catches the
// mistake at compile time instead of shipping a prop that is silently inert.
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
 * Wraps one contract tag as a React component. The tag renders immediately with no loading
 * gate — custom elements upgrade retroactively once the deployment's bundle defines them, so
 * there's nothing to wait for here. `sa-ready`/`sa-error`/`sa-view-changed` are DOM custom
 * events, not React synthetic events, so they're wired with addEventListener on the element.
 *
 * Uses `forwardRef` rather than a plain function reading `props.ref`: on React 18 a function
 * component never receives `ref` through props at all (React intercepts it and warns), and
 * `peerDependencies` promises `>=18`. `forwardRef` still works on React 19, just deprecated
 * there, so one mechanism covers the whole supported range.
 *
 * The render function's parameter is annotated directly (`props: EmbedElementProps<T>`)
 * rather than supplied as `forwardRef`'s own explicit type argument
 * (`forwardRef<HTMLElement, EmbedElementProps<T>>`): `forwardRef` routes an explicit P
 * through `PropsWithoutRef<P>`, a distributive conditional type, and `EmbedElementProps<T>`
 * contains `Omit<SaEmbedElements[T], "style">` — an indexed access keyed by an unresolved
 * generic `T`. That combination fails to collapse back to a plain object type, so every prop
 * below reads as "does not exist" on a dangling `Omit<...> | Omit<...>` union. Annotating the
 * parameter instead sidesteps `PropsWithoutRef` entirely (confirmed empirically against this
 * exact types/react version — removing the explicit type argument is what fixes it, not the
 * shape of `EmbedElementProps` itself).
 */
export function createEmbedElement<T extends keyof SaEmbedElements>(tag: T) {
  const EmbedElement = forwardRef(function EmbedElement(
    props: EmbedElementProps<T>,
    forwardedRef: Ref<HTMLElement>,
  ) {
    const { children, onReady, onError, onViewChanged, className, hidden, ...rest } = props;
    // React only translates `className` to the `class` attribute for custom elements as of
    // React 19 (part of the "full custom elements support" that release shipped); on React 18
    // it sets a literal, useless `className` attribute instead. peerDependencies promises
    // `>=18`, so this is done by hand rather than left to React's own element handling.
    // `className` wins if both are supplied: it's the React-idiomatic prop, and the one our
    // own types (`SaEmbedElements` -> `BaseElementAttributes`) steer consumers toward.
    // `hidden` is handled by hand for the same reason: on a custom (dash) element, React 18
    // serializes `hidden={false}` as the literal attribute `hidden="false"`, which HTML treats
    // as present — and therefore true — for any attribute value. React 19 omits the attribute
    // instead. Passing `undefined` rather than `false` is "no attribute" on both majors, so
    // `hidden={!isOpen}` means the same thing regardless of which React the consumer is on.
    const domProps = {
      ...rest,
      ...(className !== undefined ? { class: className } : {}),
      hidden: hidden ? true : undefined,
    };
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
