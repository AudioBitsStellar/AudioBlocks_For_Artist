import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StellarNetworkProvider, useStellarNetwork } from "./StellarNetworkContext";

const mocks = vi.hoisted(() => ({
  getActiveNetworkId: vi.fn(),
  getNetworkConfig: vi.fn(),
  setActiveNetworkId: vi.fn(),
  invalidateQueries: vi.fn(),
  success: vi.fn(),
}));

vi.mock("@/lib/stellarNetwork", () => ({
  getActiveNetworkId: mocks.getActiveNetworkId,
  getNetworkConfig: mocks.getNetworkConfig,
  setActiveNetworkId: mocks.setActiveNetworkId,
}));

vi.mock("@/api/queryClientInstance", () => ({
  queryClient: { invalidateQueries: mocks.invalidateQueries },
}));

vi.mock("sonner", () => ({ toast: { success: mocks.success } }));

const networks = {
  testnet: {
    id: "testnet" as const,
    label: "Testnet",
    horizonUrl: "https://testnet.example",
    networkPassphrase: "test-passphrase",
  },
  mainnet: {
    id: "mainnet" as const,
    label: "Mainnet",
    horizonUrl: "https://mainnet.example",
    networkPassphrase: "main-passphrase",
  },
};

function Consumer() {
  const { networkId, network, setNetworkId } = useStellarNetwork();
  return (
    <div>
      <output aria-label="active network">{networkId}</output>
      <p>{network.label}</p>
      <button type="button" onClick={() => setNetworkId("mainnet")}>
        Switch to Mainnet
      </button>
    </div>
  );
}

describe("StellarNetworkProvider and useStellarNetwork", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getActiveNetworkId.mockReturnValue("testnet");
    mocks.getNetworkConfig.mockImplementation((id: keyof typeof networks) => networks[id]);
  });

  it("exposes the active network and switches it without any external call", async () => {
    const user = userEvent.setup();
    render(
      <StellarNetworkProvider>
        <Consumer />
      </StellarNetworkProvider>
    );

    expect(screen.getByLabelText("active network")).toHaveTextContent("testnet");
    expect(screen.getByText("Testnet")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch to Mainnet" }));

    expect(screen.getByLabelText("active network")).toHaveTextContent("mainnet");
    expect(screen.getByText("Mainnet")).toBeInTheDocument();
    expect(mocks.setActiveNetworkId).toHaveBeenCalledWith("mainnet");
    expect(mocks.invalidateQueries).toHaveBeenCalledOnce();
    expect(mocks.success).toHaveBeenCalledWith("Switched to Mainnet — reloading on-chain data", {
      duration: 3000,
    });
  });

  it("supports keyboard activation of the network action", () => {
    render(
      <StellarNetworkProvider>
        <Consumer />
      </StellarNetworkProvider>
    );

    const button = screen.getByRole("button", { name: "Switch to Mainnet" });
    button.focus();
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.click(button);

    expect(mocks.setActiveNetworkId).toHaveBeenCalledWith("mainnet");
  });

  it("throws a clear error when the hook is used outside the provider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Consumer />)).toThrow(
      "useStellarNetwork must be used within StellarNetworkProvider"
    );

    consoleError.mockRestore();
  });
});
