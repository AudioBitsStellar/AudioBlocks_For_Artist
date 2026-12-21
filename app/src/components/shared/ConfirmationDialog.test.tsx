import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import ConfirmationDialog from "./ConfirmationDialog";

describe("ConfirmationDialog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when isOpen is false", () => {
    const { container } = render(
      <ConfirmationDialog
        isOpen={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders the title, message and default action labels as a modal dialog", () => {
    render(
      <ConfirmationDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("Delete track")).toBeInTheDocument();
    expect(screen.getByText("This cannot be undone.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("renders custom confirm and cancel labels when given", () => {
    render(
      <ConfirmationDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Publish release"
        message="Go live now?"
        confirmText="Publish"
        cancelText="Not yet"
      />
    );

    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not yet" })).toBeInTheDocument();
  });

  it("moves focus to the cancel button when opened", () => {
    render(
      <ConfirmationDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("calls onClose when the close icon button is clicked", () => {
    const onClose = vi.fn();
    render(
      <ConfirmationDialog
        isOpen
        onClose={onClose}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Cancel is clicked", () => {
    const onClose = vi.fn();
    render(
      <ConfirmationDialog
        isOpen
        onClose={onClose}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onConfirm and then onClose when the confirm action is clicked", () => {
    const calls: string[] = [];
    const onConfirm = vi.fn(() => calls.push("confirm"));
    const onClose = vi.fn(() => calls.push("close"));

    render(
      <ConfirmationDialog
        isOpen
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(["confirm", "close"]);
  });

  it("calls onClose when the Escape key is pressed", () => {
    const onClose = vi.fn();
    render(
      <ConfirmationDialog
        isOpen
        onClose={onClose}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("wraps focus from the last to the first focusable element on Tab", () => {
    render(
      <ConfirmationDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    const closeButton = screen.getByRole("button", { name: "Close dialog" });
    const deleteButton = screen.getByRole("button", { name: "Delete" });

    deleteButton.focus();
    expect(deleteButton).toHaveFocus();

    fireEvent.keyDown(window, { key: "Tab" });
    expect(closeButton).toHaveFocus();
  });

  it("wraps focus from the first to the last focusable element on Shift+Tab", () => {
    render(
      <ConfirmationDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete track"
        message="This cannot be undone."
      />
    );

    const closeButton = screen.getByRole("button", { name: "Close dialog" });
    const deleteButton = screen.getByRole("button", { name: "Delete" });

    closeButton.focus();
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(deleteButton).toHaveFocus();
  });
});
