import { h } from "vue";
import { SaSelfService, SecureAuthEmbedProvider } from "@secureauthcorp/embed-js/vue";
import type { EmbedConfig } from "@secureauthcorp/embed-js";

const config: EmbedConfig = {
  deploymentUrl: "https://acp.example.com",
  tenantId: "tenant",
  serverId: "server",
  tokenProvider: () => "token",
};

export const app = h(SecureAuthEmbedProvider, { config, onError: (error) => console.error(error) }, () =>
  h(SaSelfService, {
    view: "profile",
    class: ["embed", { active: true }],
    style: { height: "600px" },
    onReady: () => undefined,
    onError: (detail) => console.error(detail.type),
  }),
);

// @ts-expect-error not a view the contract defines
export const bad = h(SaSelfService, { view: "nope" });
