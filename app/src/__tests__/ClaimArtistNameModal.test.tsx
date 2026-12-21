import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";

const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

import ClaimArtistNameModal from "@/components/common/modals/ClaimArtistNameModal";

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function renderModal(open = true) {
  const onOpenChange = vi.fn();
  render(<ClaimArtistNameModal open={open} onOpenChange={onOpenChange} />);
  return onOpenChange;
}

/** Types a valid, available artist name and waits out the availability debounce. */
async function typeAvailableName(name = "Nova") {
  fireEvent.change(screen.getByLabelText("Artist name"), { target: { value: name } });
  await advance(500);
}

beforeEach(() => {
  vi.useFakeTimers();
  mockPush.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ClaimArtistNameModal", () => {
  it("renders nothing when closed", () => {
    renderModal(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the search step, with Next disabled, when open", () => {
    renderModal();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Search Artist Name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("shows a validation error for a name that is too short", () => {
    renderModal();
    fireEvent.change(screen.getByLabelText("Artist name"), { target: { value: "A" } });
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 2 characters/i);
  });

  it("checks availability after a debounce and enables Next", async () => {
    renderModal();
    fireEvent.change(screen.getByLabelText("Artist name"), { target: { value: "Nova" } });
    expect(screen.getByText(/checking availability/i)).toBeInTheDocument();

    await advance(500);

    expect(screen.getByText(/username available/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("advances from the search step through to the claim step", async () => {
    renderModal();
    await typeAvailableName();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Claim Your Artist Name")).toBeInTheDocument();
    expect(screen.getByText("2/2")).toBeInTheDocument();
  });

  it("toggles a connected service between Connect and Connected", async () => {
    renderModal();
    await typeAvailableName();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    const twitterRow = screen.getByText("X (Twitter)").closest("div");
    expect(twitterRow).not.toBeNull();
    const twitterButton = within(twitterRow!).getByRole("button");

    expect(twitterButton).toHaveTextContent("Connect");
    fireEvent.click(twitterButton);
    expect(twitterButton).toHaveTextContent("Connected");
    fireEvent.click(twitterButton);
    expect(twitterButton).toHaveTextContent("Connect");
  });

  it("cancelling closes the dialog", () => {
    const onOpenChange = renderModal();
    fireEvent.change(screen.getByLabelText("Artist name"), { target: { value: "Nova" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("the close button closes the dialog", () => {
    const onOpenChange = renderModal();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("completing the flow shows a confirmation and redirects to the dashboard", async () => {
    const onOpenChange = renderModal();
    await typeAvailableName();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Complete" }));

    expect(screen.getByText("Completed!")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();

    await advance(2000);

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockPush).toHaveBeenCalledWith("/dashboard/overview");
  });
});
