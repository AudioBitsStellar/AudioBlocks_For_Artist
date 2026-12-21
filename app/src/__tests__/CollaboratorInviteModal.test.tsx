import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import CollaboratorInviteModal from "@/components/common/modals/CollaboratorInviteModal";
import { toast } from "sonner";
import { clearInvites, createInvite, listInvites } from "@/services/collaboratorService";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("CollaboratorInviteModal (#930)", () => {
  beforeEach(() => {
    clearInvites();
    vi.clearAllMocks();
  });

  it("renders nothing when closed", () => {
    const { container } = render(
      <CollaboratorInviteModal open={false} onOpenChange={vi.fn()} onInvited={vi.fn()} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders the invite form fields and actions when open", () => {
    render(<CollaboratorInviteModal open onOpenChange={vi.fn()} onInvited={vi.fn()} />);

    expect(screen.getByRole("heading", { name: /invite a co-artist/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^role/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send invite/i })).toBeInTheDocument();
  });

  it("shows a validation error and does not create an invite when the email is empty", () => {
    render(<CollaboratorInviteModal open onOpenChange={vi.fn()} onInvited={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /send invite/i }));

    expect(screen.getByRole("alert")).toHaveTextContent("Email address is required");
    expect(listInvites()).toHaveLength(0);
  });

  it("shows a validation error for a malformed email address", () => {
    render(<CollaboratorInviteModal open onOpenChange={vi.fn()} onInvited={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send invite/i }));

    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    expect(listInvites()).toHaveLength(0);
  });

  it("sends an invite, notifies the caller and resets the form on success", () => {
    const onInvited = vi.fn();
    const onOpenChange = vi.fn();
    render(<CollaboratorInviteModal open onOpenChange={onOpenChange} onInvited={onInvited} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "co-artist@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^role/i), { target: { value: "viewer" } });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: "Join my workspace!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send invite/i }));

    expect(onInvited).toHaveBeenCalledTimes(1);
    expect(onInvited.mock.calls[0][0]).toMatchObject({
      email: "co-artist@example.com",
      role: "viewer",
      status: "pending",
    });
    expect(toast.success).toHaveBeenCalledWith("Invitation sent to co-artist@example.com");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(listInvites()).toHaveLength(1);
  });

  it("blocks a duplicate invite for an email with a pending invitation", () => {
    createInvite({ email: "dup@example.com", role: "viewer" });

    render(<CollaboratorInviteModal open onOpenChange={vi.fn()} onInvited={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "dup@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send invite/i }));

    expect(screen.getByText("This person already has a pending invitation.")).toBeInTheDocument();
    expect(listInvites()).toHaveLength(1);
  });

  it("resets the form and closes without creating an invite when cancelled", () => {
    const onOpenChange = vi.fn();
    const onInvited = vi.fn();
    render(<CollaboratorInviteModal open onOpenChange={onOpenChange} onInvited={onInvited} />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "someone@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onInvited).not.toHaveBeenCalled();
    expect(listInvites()).toHaveLength(0);
  });

  it("has no accessibility violations when open", async () => {
    const { container } = render(
      <CollaboratorInviteModal open onOpenChange={vi.fn()} onInvited={vi.fn()} />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
