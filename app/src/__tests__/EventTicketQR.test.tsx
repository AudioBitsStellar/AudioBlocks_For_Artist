import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { toast } from "sonner";
import { EventTicketQR } from "@/components/events/EventTicketQR";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockGenerateQRDataURI = vi.fn();
const mockDownloadQRCode = vi.fn();

vi.mock("@/utils/qrcode", () => ({
  generateQRDataURI: (...args: unknown[]) => mockGenerateQRDataURI(...args),
  downloadQRCode: (...args: unknown[]) => mockDownloadQRCode(...args),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("EventTicketQR", () => {
  it("shows a loading state before the QR code image resolves", () => {
    mockGenerateQRDataURI.mockReturnValue(new Promise(() => {}));

    render(<EventTicketQR eventId="evt-1" ticketId="TICKET-001" eventTitle="Launch Party" />);

    expect(screen.getByText("Launch Party")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /download qr/i })).toBeDisabled();
  });

  it("renders the QR code image once generated, with the ticket id and attendee name", async () => {
    mockGenerateQRDataURI.mockResolvedValue("data:image/png;base64,abc123");

    render(
      <EventTicketQR
        eventId="evt-1"
        ticketId="TICKET-001"
        eventTitle="Launch Party"
        attendeeName="Alice Johnson"
      />
    );

    await waitFor(() =>
      expect(screen.getByRole("img", { name: "QR code for ticket TICKET-001" })).toBeInTheDocument()
    );
    expect(mockGenerateQRDataURI).toHaveBeenCalledWith("evt-1", "TICKET-001", 180);
    expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
    expect(screen.getByText("Ticket #TICKET-001")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /download qr/i })).toBeEnabled();
  });

  it("omits the attendee name when none is given", async () => {
    mockGenerateQRDataURI.mockResolvedValue("data:image/png;base64,abc123");

    render(<EventTicketQR eventId="evt-1" ticketId="TICKET-002" eventTitle="Launch Party" />);

    await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());
    expect(screen.queryByText("Alice Johnson")).not.toBeInTheDocument();
  });

  it("re-generates the QR code when the ticket id changes", async () => {
    mockGenerateQRDataURI.mockResolvedValue("data:image/png;base64,abc123");

    const { rerender } = render(
      <EventTicketQR eventId="evt-1" ticketId="TICKET-001" eventTitle="Launch Party" />
    );
    await waitFor(() => expect(mockGenerateQRDataURI).toHaveBeenCalledTimes(1));

    rerender(<EventTicketQR eventId="evt-1" ticketId="TICKET-002" eventTitle="Launch Party" />);
    await waitFor(() => expect(mockGenerateQRDataURI).toHaveBeenCalledTimes(2));
    expect(mockGenerateQRDataURI).toHaveBeenLastCalledWith("evt-1", "TICKET-002", 180);
  });

  it("shows an error toast when QR generation fails", async () => {
    mockGenerateQRDataURI.mockRejectedValue(new Error("boom"));

    render(<EventTicketQR eventId="evt-1" ticketId="TICKET-001" eventTitle="Launch Party" />);

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to generate QR code"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /download qr/i })).toBeDisabled();
  });

  it("downloads the QR code and shows a success toast when the download button is clicked", async () => {
    mockGenerateQRDataURI.mockResolvedValue("data:image/png;base64,abc123");
    mockDownloadQRCode.mockResolvedValue(undefined);

    render(<EventTicketQR eventId="evt-1" ticketId="TICKET-001" eventTitle="Launch Party" />);
    await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /download qr/i }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("QR code downloaded"));
    expect(mockDownloadQRCode).toHaveBeenCalledWith("evt-1", "TICKET-001", "ticket-TICKET-001");
  });

  it("shows an error toast when the download fails", async () => {
    mockGenerateQRDataURI.mockResolvedValue("data:image/png;base64,abc123");
    mockDownloadQRCode.mockRejectedValue(new Error("disk full"));

    render(<EventTicketQR eventId="evt-1" ticketId="TICKET-001" eventTitle="Launch Party" />);
    await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /download qr/i }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to download QR code"));
    expect(screen.getByRole("button", { name: /download qr/i })).toBeEnabled();
  });

  it("has no axe violations once the QR code has loaded", async () => {
    mockGenerateQRDataURI.mockResolvedValue("data:image/png;base64,abc123");

    const { container } = render(
      <EventTicketQR
        eventId="evt-1"
        ticketId="TICKET-001"
        eventTitle="Launch Party"
        attendeeName="Alice Johnson"
      />
    );
    await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());

    expect(await axe(container)).toHaveNoViolations();
  });
});
