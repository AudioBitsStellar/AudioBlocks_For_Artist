import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RuntimeConfigScript from "./RuntimeConfigScript";
import { getRuntimeConfig, type PublicRuntimeConfig } from "@/lib/runtimeConfig";

vi.mock("@/lib/runtimeConfig", () => ({
  getRuntimeConfig: vi.fn(),
}));

const config: PublicRuntimeConfig = {
  apiBaseUrl: "https://api.example.test",
  privyAppId: "test-app",
  stellarNetworkPassphrase: "Test Network",
  horizonUrl: "https://horizon.example.test",
  stellarRpcUrl: "https://rpc.example.test",
  useMockData: false,
  featureFlags: "newDashboard=true",
  baseUrl: "https://example.test",
  listenerAppUrl: "https://listen.example.test",
};

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("RuntimeConfigScript", () => {
  it("serializes the runtime configuration into the bootstrap script", () => {
    vi.mocked(getRuntimeConfig).mockReturnValue(config);

    const { container } = render(<RuntimeConfigScript />);
    const script = container.querySelector("#runtime-config-bootstrap");

    expect(script?.tagName).toBe("SCRIPT");
    expect(script?.textContent).toBe(`window.__RUNTIME_CONFIG__ = ${JSON.stringify(config)};`);
    expect(getRuntimeConfig).toHaveBeenCalledOnce();
  });

  it("preserves empty and false configuration values", () => {
    const minimalConfig = { ...config, privyAppId: "", useMockData: false, featureFlags: "" };
    vi.mocked(getRuntimeConfig).mockReturnValue(minimalConfig);

    const { container } = render(<RuntimeConfigScript />);

    expect(container.querySelector("script")?.textContent).toContain('"privyAppId":""');
    expect(container.querySelector("script")?.textContent).toContain('"useMockData":false');
    expect(container.querySelector("script")?.textContent).toContain('"featureFlags":""');
  });

  it("propagates configuration errors instead of emitting an invalid script", () => {
    const error = new Error("Runtime configuration unavailable");
    vi.mocked(getRuntimeConfig).mockImplementation(() => {
      throw error;
    });

    expect(() => RuntimeConfigScript()).toThrow(error);
  });
});
