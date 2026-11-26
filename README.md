# @secureauthcorp/embed-js

A thin loader for embeddable self-service elements — `<sa-self-service>` and friends.

This package bundles no UI. At runtime it `import()`s a bundle from **your own
deployment**, which is the thing that actually defines the custom elements and renders
them. This package only knows how to find that bundle and hand it your config.

## Documentation

Start with the [embedded components overview](https://docs.secureauth.com/iam/embedded-components)
for the full picture. From there:

- [Quickstart](https://docs.secureauth.com/iam/embed-quickstart) — get a working embed end to end
- [TypeScript and frameworks](https://docs.secureauth.com/iam/embed-typescript) — React, Vue, Preact, Solid setup
- [Element reference](https://docs.secureauth.com/iam/embed-element-reference) — every element, attribute, and event

## Install

```bash
npm install @secureauthcorp/embed-js
```

React users who want typed wrapper components also need `react` (`>=18`) as a peer
dependency — already satisfied in most React apps.

The types need **TypeScript 5.1 or later** and, for the React entries, **`@types/react`
18.2.8 or later**. Older versions of either reject `SecureAuthEmbedProvider` with `TS2786`.
Set `moduleResolution` to `bundler`, `node16` or `nodenext`: the entry points are only
reachable through the package's `exports` map.

## React

Wrap the part of your app that uses the elements in `SecureAuthEmbedProvider`, then
render a component:

```tsx
import { useMemo } from "react";
import { SecureAuthEmbedProvider, SaSelfService } from "@secureauthcorp/embed-js/react";

function App() {
  const config = useMemo(
    () => ({
      deploymentUrl: "https://acp.example.com",
      tenantId: "my-tenant",
      serverId: "my-workspace",
      tokenProvider: () => getAccessToken(),
    }),
    [],
  );

  return (
    <SecureAuthEmbedProvider
      config={config}
      onError={(error) => console.error("embed failed to load", error)}
    >
      <SaSelfService view="profile" onReady={() => console.log("ready")} />
    </SecureAuthEmbedProvider>
  );
}
```

The provider triggers the load and `init` call as an effect; it does not block or gate
its children. Elements render immediately and upgrade in place once the deployment's
bundle defines them — there's no loading state to wait for.

The provider only re-initialises when the config's *values* change, not when a fresh
object is passed — an inline literal (skipping the `useMemo` above) works correctly too,
it just re-evaluates the comparison every render. `useMemo` (or hoisting the config
outside the component) is still the clearer way to write it when the config doesn't
depend on props or state.

When the signed-in person changes while the provider stays mounted — an account
switcher or an impersonation flow, for example — give it a `key` that changes with the
identity. The elements request a token once and reuse it until a request fails
authorisation, so without a new `key` the provider has no way to tell that a different
person is now signed in:

```tsx
<SecureAuthEmbedProvider key={userId} config={config}>
```

A `key` does not help with `deploymentUrl`: custom elements are registered page-wide, so
once one deployment's bundle has defined the tags, another deployment's bundle cannot
replace them. Use one deployment per page load.

Other generated components: `SaSelfServiceProfile`, `SaSelfServiceSecurity`,
`SaSelfServicePrivacy`, `SaSelfServiceApplications`.

## Plain tags

Writing the custom element tags directly — without the generated React wrapper
components — needs a typings import so the tags typecheck in JSX. Which entry to import
depends on how your JSX resolves `IntrinsicElements`, not just "which framework":

- **React, either 18 or 19**: import `@secureauthcorp/embed-js/jsx/react`. It carries
  React's own element props, so `onClick`, `ref`, and `key` work on the tags — and it's
  correct on both majors, since it augments React 18's classic global `JSX` namespace and
  React 19's `React.JSX` namespace alike.
- **A framework-less `jsx: "preserve"` setup**: import `@secureauthcorp/embed-js/jsx`. It
  reads the bare global `JSX.IntrinsicElements` that this entry augments.
- **Vue 3 TSX** (`jsxImportSource: "vue"`, the standard setup): `@secureauthcorp/embed-js/jsx`
  does not work here — Vue resolves `JSX` from `vue/jsx-runtime`, never the bare global.
  Augment that namespace directly, as for Preact below:

  ```ts
  import type { SaEmbedElements } from "@secureauthcorp/embed-js";

  declare module "vue/jsx-runtime" {
    namespace JSX {
      interface IntrinsicElements extends SaEmbedElements {}
    }
  }
  ```

- **Preact**: `@secureauthcorp/embed-js/jsx` does not work here — Preact resolves `JSX`
  from its own module's namespace (`preact.JSX`), never the bare global, so the
  augmentation is never consulted. Augment the namespace directly instead, using
  `SaEmbedElements` from the package root:

  ```ts
  import type { SaEmbedElements } from "@secureauthcorp/embed-js";

  declare module "preact" {
    namespace JSX {
      interface IntrinsicElements extends SaEmbedElements {}
    }
  }
  ```

- **Solid**: same problem, with one extra step. Solid resolves `JSX` from its own module's
  namespace too (`solid-js.JSX`), so augment that directly — but Solid's JSX types live in
  `solid-js/jsx-runtime`, not its root module, so a bare `declare module "solid-js"` can't
  find anything to augment unless the root module is already loaded into the program. Add
  an empty-import side-effect to pull it in first:

  ```ts
  import type {} from "solid-js";
  import type { SaEmbedElements } from "@secureauthcorp/embed-js";

  declare module "solid-js" {
    namespace JSX {
      interface IntrinsicElements extends SaEmbedElements {}
    }
  }
  ```

```tsx
import "@secureauthcorp/embed-js/jsx/react"; // or "@secureauthcorp/embed-js/jsx" for framework-less setups
import { init } from "@secureauthcorp/embed-js";

init({
  deploymentUrl: "https://acp.example.com",
  tenantId: "my-tenant",
  serverId: "my-workspace",
  tokenProvider: () => getAccessToken(),
}).catch((error: unknown) => console.error("embed failed to load", error));

function Profile() {
  return <sa-self-service view="profile" />;
}
```

`./jsx` and `./jsx/react` only add type information — import at most one of them in the
same program. They describe the same tags with incompatible prop shapes, but don't count on
the type checker to catch it if you import both: the conflicting declaration is reported
inside `node_modules/@types/react/index.d.ts`, so `skipLibCheck: true` — the setting most
app templates use, and the setting this repo's own `tsconfig` uses — suppresses it
entirely. With `skipLibCheck: false` you'll see `TS2320`. With it `true` (the common case),
what you see instead depends on your React major: on React 19, the tags fail to typecheck
(`TS2339: Property 'sa-self-service' does not exist on type 'JSX.IntrinsicElements'`); on
React 18, there's no diagnostic at all — the framework-agnostic `./jsx` augmentation
silently wins, you lose the very props `./jsx/react` exists to give you, and the error you
eventually hit points at one of your own props (e.g. `onClick`) rather than at the
duplicate import. The Vue/Preact/Solid recipes above don't import either entry, so they don't
conflict with anything.

## Using `import()` directly

`init`, `loadEmbed`, and `getManifest` all resolve to `/embed/v1/embed.js` under the
`deploymentUrl` you pass — that's all this package does. If you don't need React, the
generated components, or the typed custom-element tags, you can skip this package
entirely and `import()` that URL yourself:

```ts
const embed = await import("https://acp.example.com/embed/v1/embed.js");

embed.init({
  deploymentUrl: "https://acp.example.com",
  tenantId: "my-tenant",
  serverId: "my-workspace",
  tokenProvider: () => getAccessToken(),
});
```

Prefer this when you want zero dependency on this package — e.g. a non-npm project, or
a bundler/CSP setup where adding another package to resolve is more friction than typing
one URL. Prefer the package when you want the types, the React components, or the
dev-mode warning for elements your deployment doesn't actually serve. That warning checks
the elements on the page when `init` resolves; an element rendered later is not checked.

## What this package does and does not do

- It ships **no UI**. The elements — their markup, styling, and behavior — come entirely
  from **your own deployment**, fetched from `${deploymentUrl}/embed/v1/embed.js` at
  runtime.
- At runtime, the version of this package you install says nothing about which elements,
  attributes, or views you get — plain tags work this way, since that's determined by what
  your deployment serves at `/embed/v1`, independently of when you last upgraded this
  package. The *typed* surface — the generated React components and `BaseElementAttributes`
  — is different: both are frozen at whatever your installed version shipped, so an
  element or attribute a newer deployment serves is a type error until you upgrade the
  package to match. For the full list of elements, attributes, and events — which this
  README doesn't duplicate — see the
  [element reference](https://docs.secureauth.com/iam/embed-element-reference).
- This package contacts **no SecureAuth-operated host**. Every URL it ever requests is
  derived from the `deploymentUrl` you pass in — there is no default, fallback, or
  telemetry endpoint pointing anywhere else. If you self-host, nothing here phones home.
- `deploymentUrl` must be an absolute `http(s)` URL, and it is code you load: the bundle
  it serves runs with your page's privileges. Never build it from user input.

## License

Apache-2.0
