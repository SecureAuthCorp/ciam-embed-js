import "@secureauthcorp/embed-js/jsx/react";
import { init } from "@secureauthcorp/embed-js";

void init({
  deploymentUrl: "https://acp.example.com",
  tenantId: "tenant",
  serverId: "server",
  tokenProvider: () => "token",
});

export const tag = <sa-self-service view="profile" onClick={() => undefined} />;

// @ts-expect-error not a view the contract defines
export const bad = <sa-self-service view="nope" />;
