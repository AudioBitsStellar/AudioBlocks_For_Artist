import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { mockPrivyProvider, mockGetRuntimeConfig } = vi.hoisted(() => ({
  mockPrivyProvider: vi.fn(
    ({
      appId,
      config,
      children,
    }: {
      appId: string;
      config: unknown;
      children: React.ReactNode;
    }) => (
      <div data-testid="privy" data-app-id={appId} data-config={JSON.stringify(config)}>
        {children}
      </div>
    )
  ),
  mockGetRuntimeConfig: vi.fn(),
}));

vi.mock("@privy-io/react-auth", () => ({
  PrivyProvider: mockPrivyProvider,
}));

vi.mock("@/lib/runtimeConfig", () => ({
  getRuntimeConfig: mockGetRuntimeConfig,
}));

import PrivyProvider from "@/context/PrivyProvider";

afterEach(() => {
  vi.clearAllMocks();
});

describe("PrivyProvider", () => {
  it("renders its children", () => {
    mockGetRuntimeConfig.mockReturnValue({ privyAppId: "app-123" });
    render(
      <PrivyProvider>
        <span>hello</span>
      </PrivyProvider>
    );
    expect(screen.getByText("hello")).toBeInTheDocument();
  });

  it("passes the app id from the runtime config", () => {
    mockGetRuntimeConfig.mockReturnValue({ privyAppId: "runtime-app-id" });
    render(
      <PrivyProvider>
        <span>child</span>
      </PrivyProvider>
    );
    expect(screen.getByTestId("privy")).toHaveAttribute("data-app-id", "runtime-app-id");
  });

  it("configures email, wallet and google login with a dark themed embedded wallet", () => {
    mockGetRuntimeConfig.mockReturnValue({ privyAppId: "app-123" });
    render(
      <PrivyProvider>
        <span>child</span>
      </PrivyProvider>
    );

    expect(mockPrivyProvider).toHaveBeenCalledWith(
      expect.objectContaining({
        appId: "app-123",
        config: {
          loginMethods: ["email", "wallet", "google"],
          appearance: {
            theme: "dark",
            accentColor: "#D2045B",
          },
          embeddedWallets: {
            createOnLogin: "users-without-wallets",
          },
        },
      }),
      undefined
    );
  });

  it("re-reads the runtime config on every render rather than caching a stale app id", () => {
    mockGetRuntimeConfig.mockReturnValue({ privyAppId: "first-id" });
    const { rerender } = render(
      <PrivyProvider>
        <span>child</span>
      </PrivyProvider>
    );
    expect(screen.getByTestId("privy")).toHaveAttribute("data-app-id", "first-id");

    mockGetRuntimeConfig.mockReturnValue({ privyAppId: "second-id" });
    rerender(
      <PrivyProvider>
        <span>child</span>
      </PrivyProvider>
    );
    expect(screen.getByTestId("privy")).toHaveAttribute("data-app-id", "second-id");
  });
});
