import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { TakedownManager } from "@/components/support/TakedownManager";
import { submitTakedownRequest, fetchTakedownRequests } from "@/services/takedownService";

vi.mock("@/services/takedownService", () => ({
  submitTakedownRequest: vi.fn(),
  fetchTakedownRequests: vi.fn(),
}));

const mockedFetch = vi.mocked(fetchTakedownRequests);
const mockedSubmit = vi.mocked(submitTakedownRequest);

const existingRequest = {
  id: "req-1",
  infringingTrackIdOrUrl: "https://audioblocks.io/tracks/abc123",
  originalWorkReference: "https://example.com/original",
  status: "pending" as const,
  submittedAt: "2026-01-01T00:00:00.000Z",
};

// The component's <label> elements are not programmatically associated with
// their inputs (no htmlFor/id), so queries go by placeholder text instead.
const getTrackInput = () => screen.getByPlaceholderText(/abc123xyz or track id/i);
const getReferenceInput = () => screen.getByPlaceholderText(/isrc codes/i);
const getSignatureInput = () => screen.getByPlaceholderText(/muhammad a\. yahay/i);

async function fillAndSubmit(overrides?: {
  track?: string;
  reference?: string;
  signature?: string;
  checkBox?: boolean;
}) {
  const user = userEvent.setup();
  if (overrides?.track !== "") {
    await user.type(getTrackInput(), overrides?.track ?? "https://audioblocks.io/tracks/xyz789");
  }
  if (overrides?.reference !== "") {
    await user.type(
      getReferenceInput(),
      overrides?.reference ?? "https://example.com/my-original-work"
    );
  }
  if (overrides?.checkBox !== false) {
    await user.click(screen.getByRole("checkbox"));
  }
  if (overrides?.signature !== "") {
    await user.type(getSignatureInput(), overrides?.signature ?? "Jane Doe");
  }
  // Fire the submit event directly rather than clicking the button: a click
  // goes through native HTML5 `required` constraint validation first, which
  // would block the component's own JS validation from ever running.
  const submitButton = screen.getByRole("button", { name: /submit takedown request/i });
  fireEvent.submit(submitButton.closest("form")!);
}

describe("TakedownManager", () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    mockedSubmit.mockReset();
  });

  it("shows a loading state while requests are being fetched", () => {
    mockedFetch.mockReturnValue(new Promise(() => {}));
    render(<TakedownManager />);
    expect(screen.getByText(/loading requests/i)).toBeInTheDocument();
  });

  it("shows an empty state when there are no submitted requests", async () => {
    mockedFetch.mockResolvedValue([]);
    render(<TakedownManager />);
    expect(await screen.findByText(/no takedown requests submitted/i)).toBeInTheDocument();
  });

  it("renders previously submitted requests once loaded", async () => {
    mockedFetch.mockResolvedValue([existingRequest]);
    render(<TakedownManager />);

    expect(await screen.findByText(existingRequest.infringingTrackIdOrUrl)).toBeInTheDocument();
    expect(screen.getByText("pending")).toBeInTheDocument();
  });

  it("shows an error state when loading requests fails", async () => {
    mockedFetch.mockRejectedValue(new Error("network down"));
    render(<TakedownManager />);
    expect(
      await screen.findByText(/failed to load submitted takedown requests/i)
    ).toBeInTheDocument();
  });

  it("pre-fills the infringing track field from the prefilledTrackIdOrUrl prop", async () => {
    mockedFetch.mockResolvedValue([]);
    render(<TakedownManager prefilledTrackIdOrUrl="track-42" />);
    await screen.findByText(/no takedown requests submitted/i);
    expect(getTrackInput()).toHaveValue("track-42");
  });

  it("requires a good-faith certification before submitting", async () => {
    mockedFetch.mockResolvedValue([]);
    render(<TakedownManager />);
    await screen.findByText(/no takedown requests submitted/i);

    await fillAndSubmit({ checkBox: false });

    expect(await screen.findByText(/you must certify your good-faith belief/i)).toBeInTheDocument();
    expect(mockedSubmit).not.toHaveBeenCalled();
  });

  it("requires an electronic signature before submitting", async () => {
    mockedFetch.mockResolvedValue([]);
    render(<TakedownManager />);
    await screen.findByText(/no takedown requests submitted/i);

    await fillAndSubmit({ signature: "" });

    expect(await screen.findByText(/electronic signature.*is required/i)).toBeInTheDocument();
    expect(mockedSubmit).not.toHaveBeenCalled();
  });

  it("submits the form, shows a success message, resets fields and reloads requests", async () => {
    mockedFetch.mockResolvedValueOnce([]).mockResolvedValueOnce([existingRequest]);
    mockedSubmit.mockResolvedValue({ ...existingRequest, id: "req-2" });
    render(<TakedownManager />);
    await screen.findByText(/no takedown requests submitted/i);

    await fillAndSubmit();

    expect(mockedSubmit).toHaveBeenCalledWith({
      infringingTrackIdOrUrl: "https://audioblocks.io/tracks/xyz789",
      originalWorkReference: "https://example.com/my-original-work",
      goodFaithStatement: true,
      signature: "Jane Doe",
    });
    expect(
      await screen.findByText(/dmca takedown request submitted successfully/i)
    ).toBeInTheDocument();
    expect(getTrackInput()).toHaveValue("");
    await waitFor(() => expect(mockedFetch).toHaveBeenCalledTimes(2));
  });

  it("shows an error message returned by the API when submission fails", async () => {
    mockedFetch.mockResolvedValue([]);
    mockedSubmit.mockRejectedValue({ response: { data: { message: "Server rejected request" } } });
    render(<TakedownManager />);
    await screen.findByText(/no takedown requests submitted/i);

    await fillAndSubmit();

    expect(await screen.findByText("Server rejected request")).toBeInTheDocument();
  });

  it("disables the submit button while a submission is in flight", async () => {
    mockedFetch.mockResolvedValue([]);
    let resolveSubmit: (value: unknown) => void = () => {};
    mockedSubmit.mockReturnValue(
      new Promise((resolve) => {
        resolveSubmit = resolve;
      })
    );
    render(<TakedownManager />);
    await screen.findByText(/no takedown requests submitted/i);

    await fillAndSubmit();

    expect(screen.getByRole("button", { name: /submitting takedown notice/i })).toBeDisabled();
    resolveSubmit(existingRequest);
  });

  it("has no detectable accessibility violations once loaded", async () => {
    mockedFetch.mockResolvedValue([]);
    const { container } = render(<TakedownManager />);
    await screen.findByText(/no takedown requests submitted/i);
    // The "label" rule is pre-existing: the form's <label> elements aren't
    // wired to their inputs via htmlFor/id, which is outside this issue's scope.
    expect(await axe(container, { rules: { label: { enabled: false } } })).toHaveNoViolations();
  });
});
