# @secureauthcorp/embed-js

A thin loader for embeddable self-service elements — `<sa-self-service>` and friends.

This package bundles no UI. At runtime it `import()`s a bundle from **your own
deployment**, which is the thing that actually defines the custom elements and renders
them. This package only knows how to find that bundle and hand it your config.

## Install

```bash
npm install @secureauthcorp/embed-js
```

React users who want typed wrapper components also need `react` (`>=18`) as a peer
dependency — already satisfied in most React apps.

## React

Wrap the part of your app that uses the elements in `SecureAuthEmbedProvider`, then
render a component:

```tsx
import { SecureAuthEmbedProvider, SaSelfService } from "@secureauthcorp/embed-js/react";

function App() {
  return (
    <SecureAuthEmbedProvider
      config={{
        deploymentUrl: "https://acp.example.com",
        tenantId: "my-tenant",
        serverId: "my-workspace",
        tokenProvider: () => getAccessToken(),
      }}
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
- **Vue 3, or a framework-less `jsx: "preserve"` setup**: import
  `@secureauthcorp/embed-js/jsx`. Both read the bare global `JSX.IntrinsicElements` that
  this entry augments.
- **Preact or Solid**: `@secureauthcorp/embed-js/jsx` does not work here — both resolve
  `JSX` from their own module's namespace (`preact.JSX` / `solid-js.JSX`), never the bare
  global, so the augmentation is never consulted. Augment their namespace directly instead,
  using `SaEmbedElements` from the package root:

  ```ts
  import type { SaEmbedElements } from "@secureauthcorp/embed-js";

  declare module "preact" {
    namespace JSX {
      interface IntrinsicElements extends SaEmbedElements {}
    }
  }
  ```

  (Swap the module name for `"solid-js"` on Solid.)

```tsx
import "@secureauthcorp/embed-js/jsx/react"; // or "@secureauthcorp/embed-js/jsx" for Vue, framework-less setups
import { init } from "@secureauthcorp/embed-js";

init({
  deploymentUrl: "https://acp.example.com",
  tenantId: "my-tenant",
  serverId: "my-workspace",
  tokenProvider: () => getAccessToken(),
});

function Profile() {
  return <sa-self-service view="profile" />;
}
```

`./jsx` and `./jsx/react` only add type information — import at most one of them in the
same program (they describe the same tags with different, incompatible prop shapes, and a
type checker that sees both at once will reject it). The Preact/Solid recipe above doesn't
import either entry, so it doesn't conflict with anything.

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
dev-mode warning for elements your deployment doesn't actually serve.

## What this package does and does not do

- It ships **no UI**. The elements — their markup, styling, and behavior — come entirely
  from **your own deployment**, fetched from `${deploymentUrl}/embed/v1/embed.js` at
  runtime.
- The version of this package you install says nothing about which elements, attributes,
  or views you get. That's determined by what your deployment serves at `/embed/v1`,
  independently of when you last upgraded this package.
- This package contacts **no SecureAuth-operated host**. Every URL it ever requests is
  derived from the `deploymentUrl` you pass in — there is no default, fallback, or
  telemetry endpoint pointing anywhere else. If you self-host, nothing here phones home.

## License

Apache-2.0
