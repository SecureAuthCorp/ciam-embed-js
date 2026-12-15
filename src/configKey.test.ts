import { describe, expect, it } from "vitest";
import { configKey } from "./configKey.js";

const base = {
  deploymentUrl: "https://acp.example.com",
  tenantId: "tenant-1",
  serverId: "server-1",
};

describe("configKey", () => {
  it("is the same for equal values in a different key order, nested objects included", () => {
    const a = configKey({
      ...base,
      theme: { mode: "light", style: { light: { primaryColor: "#000", surfaceColor: "#fff" } } },
    });
    const b = configKey({
      theme: { style: { light: { surfaceColor: "#fff", primaryColor: "#000" } }, mode: "light" },
      serverId: "server-1",
      tenantId: "tenant-1",
      deploymentUrl: "https://acp.example.com",
    });

    expect(a).toBe(b);
  });

  it("changes when a value changes", () => {
    expect(configKey(base)).not.toBe(configKey({ ...base, tenantId: "other" }));
  });
});
