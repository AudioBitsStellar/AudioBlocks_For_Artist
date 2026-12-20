import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRuntimeConfig, type PublicRuntimeConfig } from "@/lib/runtimeConfig";

const environmentKeys = [
  "API_BASE_URL", "PRIVY_APP_ID", "STELLAR_NETWORK_PASSPHRASE", "HORIZON_URL",
  "STELLAR_RPC_URL", "USE_MOCK_DATA", "FEATURE_FLAGS", "BASE_URL", "LISTENER_APP_URL",
];
const injected: PublicRuntimeConfig = {
  apiBaseUrl: "https://api.example.test", privyAppId: "test-app",
  stellarNetworkPassphrase: "test-network", horizonUrl: "https://horizon.example.test",
  stellarRpcUrl: "https://rpc.example.test", useMockData: true, featureFlags: "test",
  baseUrl: "https://example.test", listenerAppUrl: "https://listener.example.test",
};
let previous: PublicRuntimeConfig | undefined;
beforeEach(() => {
  previous = window.__RUNTIME_CONFIG__;
  delete window.__RUNTIME_CONFIG__;
  for (const key of environmentKeys) vi.stubEnv("NEXT_PUBLIC_" + key, "");
});
afterEach(() => {
  vi.unstubAllGlobals();
  if (previous === undefined) delete window.__RUNTIME_CONFIG__;
  else window.__RUNTIME_CONFIG__ = previous;
  vi.unstubAllEnvs();
});

describe("public runtime configuration", () => {
  it("prefers browser injection over environment variables", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://ignored.example.test");
    window.__RUNTIME_CONFIG__ = injected;
    expect(getRuntimeConfig()).toEqual(injected);
  });

  it("uses safe defaults for absent or empty environment settings", () => {
    expect(getRuntimeConfig()).toEqual({
      apiBaseUrl: "http://localhost:3001", privyAppId: "",
      stellarNetworkPassphrase: "Test SDF Network ; September 2015",
      horizonUrl: "https://horizon-testnet.stellar.org",
      stellarRpcUrl: "https://soroban-testnet.stellar.org", useMockData: false,
      featureFlags: "", baseUrl: "https://audioblocks.io", listenerAppUrl: "https://audioblocks.io",
    });
  });

  it("reads configured values on each invocation even without window", () => {
    vi.stubGlobal("window", undefined);
    const values = [
      injected.apiBaseUrl, injected.privyAppId, injected.stellarNetworkPassphrase,
      injected.horizonUrl, injected.stellarRpcUrl, "true", injected.featureFlags,
      injected.baseUrl, injected.listenerAppUrl,
    ];
    environmentKeys.forEach((key, index) => vi.stubEnv("NEXT_PUBLIC_" + key, values[index]));
    expect(getRuntimeConfig()).toEqual(injected);
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK_DATA", "TRUE");
    expect(getRuntimeConfig().useMockData).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://changed.example.test");
    expect(getRuntimeConfig().apiBaseUrl).toBe("https://changed.example.test");
  });
});
