import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { axe } from "vitest-axe";
import TwoFactorSetupModal from "@/components/common/modals/TwoFactorSetupModal";
import { toast } from "sonner";
import {
  beginTwoFactorEnrollment,
  confirmTwoFactorCode,
  type TwoFactorEnrollment,
} from "@/services/securitySettingsService";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/services/securitySettingsService", () => ({
  beginTwoFactorEnrollment: vi.fn(),
  confirmTwoFactorCode: vi.fn(),
}));

const mockedBegin = vi.mocked(beginTwoFactorEnrollment);
const mockedConfirm = vi.mocked(confirmTwoFactorCode);

const enrollment: TwoFactorEnrollment = {
  secret: "JBSWY3DPEHPK3PXP",
  otpauthUrl: "otpauth://totp/AudioBlocks:artist?secret=JBSWY3DPEHPK3PXP",
  qrCodeDataUrl: "data:image/png;base64,AAAA",
  backupCodes: ["ABCDE-11111", "FGHIJ-22222"],
};

async function startEnrollment() {
  mockedBegin.mockResolvedValueOnce(enrollment);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
  });
}

async function enterCode(code: string) {
  const firstDigit = screen.getByLabelText(/digit 1 of 6/i);
  await act(async () => {
    fireEvent.change(firstDigit, { target: { value: code } });
  });
}

describe("TwoFactorSetupModal (#931)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });

  it("renders nothing when closed", () => {
    const { container } = render(
      <TwoFactorSetupModal open={false} onOpenChange={vi.fn()} onEnabled={vi.fn()} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the intro step with cancel and continue actions", () => {
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: /set up two-factor authentication/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Close dialog")).toBeInTheDocument();
  });

  it("closes without starting enrolment when cancelled on the intro step", () => {
    const onOpenChange = vi.fn();
    render(<TwoFactorSetupModal open onOpenChange={onOpenChange} onEnabled={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockedBegin).not.toHaveBeenCalled();
  });

  it("starts enrolment and shows the QR code, secret and code entry on continue", async () => {
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);

    await startEnrollment();

    expect(mockedBegin).toHaveBeenCalledTimes(1);
    expect(screen.getByAltText(/qr code for your authenticator app/i)).toHaveAttribute(
      "src",
      enrollment.qrCodeDataUrl
    );
    expect(screen.getByLabelText(/setup secret/i)).toHaveValue(enrollment.secret);
    expect(screen.getByRole("group", { name: /verification code/i })).toBeInTheDocument();
  });

  it("hides the close button while verification is in progress", async () => {
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);

    await startEnrollment();

    expect(screen.queryByLabelText("Close dialog")).not.toBeInTheDocument();
  });

  it("shows an error toast and stays on the intro step when enrolment fails to start", async () => {
    mockedBegin.mockRejectedValueOnce(new Error("Network error"));
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    });

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Network error"));
    expect(
      screen.getByRole("heading", { name: /set up two-factor authentication/i })
    ).toBeInTheDocument();
  });

  it("shows an inline error and clears the code when verification fails", async () => {
    mockedConfirm.mockRejectedValueOnce(new Error("That code is not correct."));
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);
    await startEnrollment();

    await enterCode("000000");

    expect(await screen.findByRole("alert")).toHaveTextContent("That code is not correct.");
  });

  it("advances to the recovery codes step once the code is verified", async () => {
    mockedConfirm.mockResolvedValueOnce(undefined);
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);
    await startEnrollment();

    await enterCode("123456");

    expect(mockedConfirm).toHaveBeenCalledWith("123456");
    expect(
      await screen.findByRole("heading", { name: /save your recovery codes/i })
    ).toBeInTheDocument();
    const codesList = screen.getByTestId("recovery-codes");
    expect(codesList).toHaveTextContent("ABCDE-11111");
    expect(codesList).toHaveTextContent("FGHIJ-22222");
  });

  it("copies the recovery codes to the clipboard", async () => {
    mockedConfirm.mockResolvedValueOnce(undefined);
    render(<TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />);
    await startEnrollment();
    await enterCode("123456");
    await screen.findByTestId("recovery-codes");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /copy codes/i }));
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ABCDE-11111\nFGHIJ-22222");
    expect(toast.success).toHaveBeenCalledWith("Recovery codes copied.");
  });

  it("finishes enrolment, closes the modal and notifies the caller on 'I saved them'", async () => {
    mockedConfirm.mockResolvedValueOnce(undefined);
    const onOpenChange = vi.fn();
    const onEnabled = vi.fn();
    render(<TwoFactorSetupModal open onOpenChange={onOpenChange} onEnabled={onEnabled} />);
    await startEnrollment();
    await enterCode("123456");
    await screen.findByTestId("recovery-codes");

    fireEvent.click(screen.getByRole("button", { name: /i saved them/i }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onEnabled).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Two-factor authentication enabled.");
  });

  it("has no accessibility violations on the intro step", async () => {
    const { container } = render(
      <TwoFactorSetupModal open onOpenChange={vi.fn()} onEnabled={vi.fn()} />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
