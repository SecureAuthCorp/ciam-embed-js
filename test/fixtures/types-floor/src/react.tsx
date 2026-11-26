import { SaSelfService, SecureAuthEmbedProvider } from "@secureauthcorp/embed-js/react";
import type { EmbedConfig } from "@secureauthcorp/embed-js";

const config: EmbedConfig = {
  deploymentUrl: "https://acp.example.com",
  tenantId: "tenant",
  serverId: "server",
  tokenProvider: () => "token",
};

export const app = (
  <SecureAuthEmbedProvider config={config} onError={(error) => console.error(error)}>
    <SaSelfService
      view="profile"
      className="embed"
      style={{ height: 600 }}
      onReady={() => undefined}
      onError={(detail) => console.error(detail)}
    />
    {/* @ts-expect-error not a view the contract defines */}
    <SaSelfService view="nope" />
  </SecureAuthEmbedProvider>
);
