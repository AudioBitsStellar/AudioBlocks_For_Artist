import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import MobileMenu from "./MobileMenu";

describe("MobileMenu (#986)", () => {
  it("does not render the menu when closed", () => {
    render(<MobileMenu isOpen={false} onClose={vi.fn()} />);

    expect(screen.queryByRole("link", { name: "For Artists" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
  });

  it("renders the menu when open", () => {
    render(<MobileMenu isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByRole("img", { name: "AudioBlocks Logo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close menu" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "For Artists" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  });

  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<MobileMenu isOpen={true} onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Close menu" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the For Artists link is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<MobileMenu isOpen={true} onClose={onClose} />);

    await user.click(screen.getByRole("link", { name: "For Artists" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the Sign in link is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<MobileMenu isOpen={true} onClose={onClose} />);

    await user.click(screen.getByRole("link", { name: "Sign in" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("navigates to the correct destinations", () => {
    render(<MobileMenu isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByRole("link", { name: "For Artists" })).toHaveAttribute(
      "href",
      "/artist-portal"
    );

    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  it("supports keyboard interaction with the close button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<MobileMenu isOpen={true} onClose={onClose} />);

    const closeButton = screen.getByRole("button", { name: "Close menu" });

    closeButton.focus();

    expect(closeButton).toHaveFocus();

    await user.keyboard("{Enter}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("handles the menu being opened and closed through prop changes", async () => {
    const onClose = vi.fn();

    const { rerender } = render(<MobileMenu isOpen={false} onClose={onClose} />);

    expect(screen.queryByRole("link", { name: "For Artists" })).not.toBeInTheDocument();

    rerender(<MobileMenu isOpen={true} onClose={onClose} />);

    expect(screen.getByRole("link", { name: "For Artists" })).toBeInTheDocument();

    rerender(<MobileMenu isOpen={false} onClose={onClose} />);

    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "For Artists" })).not.toBeInTheDocument();
    });
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<MobileMenu isOpen={true} onClose={vi.fn()} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
