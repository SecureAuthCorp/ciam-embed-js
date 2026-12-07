// Generated — do not edit.
// The contract of @secureauthcorp/embed-js. The elements themselves come from your
// deployment at runtime, so this describes what /embed/v1 serves, not what the package
// bundles.

export interface EmbedColorTokens {
  primaryColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
}

export interface EmbedStyleTokens {
  /** A font file (WOFF, WOFF2 or TTF), applied in both modes. */
  fontUrl?: string;
  light?: EmbedColorTokens;
  dark?: EmbedColorTokens;
}

export interface EmbedThemeTokens {
  mode?: "light" | "dark";
  /** Apply the tenant's configured colours. Needs serverId; not fetched or applied when mode is "dark". */
  branding?: "tenant" | "none";
  style?: EmbedStyleTokens;
}

export interface EmbedConfig {
  /** Base URL of the SecureAuth deployment serving the bundle. */
  deploymentUrl: string;
  tenantId: string;
  /** Authorization server (workspace) of the end user. Required for every view. */
  serverId: string;
  /** Returns a current access token. Called once and cached, then again after a 401, when it
   * must return a renewed one. */
  tokenProvider: () => string | Promise<string>;
  theme?: EmbedThemeTokens;
  /** Hide parts of a view: tag -> section id -> visible. Absent means visible; the ids a view
   * accepts are listed as its `sections` in manifest.json. */
  sections?: Record<string, Record<string, boolean>>;
  /** Id of a stored variant of this workspace: its style and sections apply unless these
   * options say otherwise. */
  variant?: string;
  /** Applied to every <style> tag the embed injects (strict style-src CSP hosts). */
  styleNonce?: string;
}

export interface EmbedViewManifestEntry {
  tag: string;
  description: string;
  attributes: Record<string, { values?: string[]; required?: boolean }>;
  events: string[];
  children?: string[];
  /** Parts of the view a workspace can hide; ids are scoped to this tag. */
  sections?: string[];
}

/** Detail of the `sa-error` event. `gating` marks a failure that replaces the view. */
export interface SaErrorDetail {
  type: "unauthorized" | "forbidden" | "error" | "reauthentication_required";
  message?: string;
  gating?: true;
}

/** Detail of the `sa-view-changed` event, emitted by composite views on user navigation. */
export interface SaViewChangedDetail {
  view: "profile" | "security" | "privacy" | "applications";
}

export interface SaEventMap {
  "sa-ready": CustomEvent<undefined>;
  "sa-error": CustomEvent<SaErrorDetail>;
  "sa-view-changed": CustomEvent<SaViewChangedDetail>;
}

/** An element as `querySelector` and `createElement` return it: `addEventListener` knows
 * the events its tag fires. */
export interface SaEmbedElement<E extends keyof SaEventMap = keyof SaEventMap>
  extends HTMLElement {
  addEventListener<K extends E>(
    type: K,
    listener: (this: SaEmbedElement<E>, ev: SaEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions
  ): void;
  addEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: SaEmbedElement<E>, ev: HTMLElementEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ): void;
  removeEventListener<K extends E>(
    type: K,
    listener: (this: SaEmbedElement<E>, ev: SaEventMap[K]) => unknown,
    options?: boolean | EventListenerOptions
  ): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: SaEmbedElement<E>, ev: HTMLElementEventMap[K]) => unknown,
    options?: boolean | EventListenerOptions
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions
  ): void;
}

/**
 * HTML global attributes, valid on any element. Deliberately enumerated rather than an
 * open index signature: a catch-all would also swallow misspelled contract attributes,
 * which is the one thing these declarations exist to catch. `data-*` and `aria-*` need
 * no entry — TSX exempts hyphenated names from unknown-attribute checking.
 *
 * Framework props (event handlers, refs) are out of scope for a framework-agnostic file;
 * intersect with your framework's element props to get them.
 */
type BaseElementAttributes = {
  id?: string;
  /** `className` is the React/Preact alias for `class`. */
  class?: string;
  className?: string;
  style?: string | Record<string, string | number>;
  title?: string;
  slot?: string;
  part?: string;
  role?: string;
  dir?: "ltr" | "rtl" | "auto";
  lang?: string;
  hidden?: boolean;
  tabindex?: number;
  tabIndex?: number;
};

export interface SaEmbedElements {
  /**
   * End-user self-service section (profile, security, privacy, applications)
   *
   * Events: sa-ready, sa-error, sa-view-changed
   */
  "sa-self-service": {
    "view"?: "profile" | "security" | "privacy" | "applications";
  } & BaseElementAttributes;
  /**
   * End-user profile pane
   *
   * Events: sa-ready, sa-error
   */
  "sa-self-service-profile": {
    // no attributes
  } & BaseElementAttributes;
  /**
   * End-user security pane (credentials, sessions)
   *
   * Events: sa-ready, sa-error
   */
  "sa-self-service-security": {
    // no attributes
  } & BaseElementAttributes;
  /**
   * End-user privacy pane (consent & sharing — connected-application access)
   *
   * Events: sa-ready, sa-error
   */
  "sa-self-service-privacy": {
    // no attributes
  } & BaseElementAttributes;
  /**
   * End-user application catalog pane
   *
   * Events: sa-ready, sa-error
   */
  "sa-self-service-applications": {
    // no attributes
  } & BaseElementAttributes;
}

declare global {
  interface HTMLElementTagNameMap {
    "sa-self-service": SaEmbedElement<"sa-ready" | "sa-error" | "sa-view-changed">;
    "sa-self-service-profile": SaEmbedElement<"sa-ready" | "sa-error">;
    "sa-self-service-security": SaEmbedElement<"sa-ready" | "sa-error">;
    "sa-self-service-privacy": SaEmbedElement<"sa-ready" | "sa-error">;
    "sa-self-service-applications": SaEmbedElement<"sa-ready" | "sa-error">;
  }
}
