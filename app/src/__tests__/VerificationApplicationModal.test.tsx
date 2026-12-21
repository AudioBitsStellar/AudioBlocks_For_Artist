import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import VerificationApplicationModal from "@/components/common/modals/VerificationApplicationModal";
import {
  getVerificationApplication,
  getVerificationStatus,
  resetVerification,
} from "@/services/verificationService";

describe("VerificationApplicationModal (#932)", () => {
  beforeEach(() => {
    resetVerification();
  });

  it("renders nothing when closed", () => {
    const { container } = render(
      <VerificationApplicationModal open={false} onOpenChange={vi.fn()} onSubmitted={vi.fn()} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders the application form fields and actions when open", () => {
    render(<VerificationApplicationModal open onOpenChange={vi.fn()} onSubmitted={vi.fn()} />);

    expect(screen.getByRole("heading", { name: /apply for verification/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/legal name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/proof of identity link/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/additional notes/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /submit application/i })).toBeInTheDocument();
  });

  it("shows validation errors and does not submit when required fields are empty", () => {
    render(<VerificationApplicationModal open onOpenChange={vi.fn()} onSubmitted={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /submit application/i }));

    expect(screen.getByText("Legal name is required")).toBeInTheDocument();
    expect(screen.getByText("A link proving your identity is required")).toBeInTheDocument();
    expect(getVerificationStatus()).toBe("unverified");
  });

  it("shows a validation error for a proof link that isn't a valid http(s) URL", () => {
    render(<VerificationApplicationModal open onOpenChange={vi.fn()} onSubmitted={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/legal name/i), {
      target: { value: "Jamie Rivera" },
    });
    fireEvent.change(screen.getByLabelText(/proof of identity link/i), {
      target: { value: "not-a-url" },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit application/i }));

    expect(
      screen.getByText("Please enter a valid link starting with http:// or https://")
    ).toBeInTheDocument();
    expect(getVerificationStatus()).toBe("unverified");
  });

  it("submits the application, notifies the caller and closes on success", () => {
    const onSubmitted = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <VerificationApplicationModal open onOpenChange={onOpenChange} onSubmitted={onSubmitted} />
    );

    fireEvent.change(screen.getByLabelText(/legal name/i), {
      target: { value: "  Jamie Rivera  " },
    });
    fireEvent.change(screen.getByLabelText(/proof of identity link/i), {
      target: { value: "https://example.com/jamie" },
    });
    fireEvent.change(screen.getByLabelText(/additional notes/i), {
      target: { value: "Official site above." },
    });
    fireEvent.click(screen.getByRole("button", { name: /submit application/i }));

    expect(onSubmitted).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(getVerificationStatus()).toBe("pending");
    expect(getVerificationApplication()).toMatchObject({
      legalName: "Jamie Rivera",
      proofUrl: "https://example.com/jamie",
      note: "Official site above.",
    });
  });

  it("resets the form and closes without submitting when cancelled", () => {
    const onOpenChange = vi.fn();
    const onSubmitted = vi.fn();
    render(
      <VerificationApplicationModal open onOpenChange={onOpenChange} onSubmitted={onSubmitted} />
    );

    fireEvent.change(screen.getByLabelText(/legal name/i), { target: { value: "Jamie Rivera" } });
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(getVerificationStatus()).toBe("unverified");
  });

  it("closes via the dialog's close button without submitting", () => {
    const onOpenChange = vi.fn();
    render(<VerificationApplicationModal open onOpenChange={onOpenChange} onSubmitted={vi.fn()} />);

    fireEvent.click(screen.getByLabelText("Close dialog"));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(getVerificationStatus()).toBe("unverified");
  });

  it("has no accessibility violations when open", async () => {
    const { container } = render(
      <VerificationApplicationModal open onOpenChange={vi.fn()} onSubmitted={vi.fn()} />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
