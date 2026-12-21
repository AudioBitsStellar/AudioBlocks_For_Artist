import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/dynamic", () => ({
  default: () =>
    function MockMobileMenu({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
      if (!isOpen) return null;
      return (
        <div role="dialog" aria-label="Mobile navigation">
          <button type="button" aria-label="Close menu" onClick={onClose}>
            Close
          </button>
          <a href="/artist-portal">For Artists</a>
          <a href="/login">Sign in</a>
        </div>
      );
    },
}));

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("lucide-react", () => ({
  ArrowRight: () => null,
  Menu: () => null,
  X: () => null,
}));

import Navbar from "./index";

describe("Navbar", () => {
  it("renders the logo and desktop navigation links", () => {
    render(<Navbar />);

    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "AudioBlocks Logo" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "For Artists" })).toHaveAttribute(
      "href",
      "/artist-portal"
    );
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("opens and closes the mobile menu through keyboard access", async () => {
    const user = userEvent.setup();
    render(<Navbar />);

    const openButton = screen.getByRole("button", { name: "Open menu" });
    openButton.focus();
    expect(document.activeElement).toBe(openButton);
    await user.keyboard("{Enter}");

    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    expect(within(dialog).getByRole("button", { name: "Close menu" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Close menu" })[0]).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    await user.click(within(dialog).getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog", { name: "Mobile navigation" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("adds the scrolled navigation treatment only after scrolling past the threshold", () => {
    render(<Navbar />);
    const navigation = screen.getByRole("navigation");

    expect(navigation).not.toHaveClass("backdrop-blur-lg");
    window.scrollY = 21;
    fireEvent.scroll(window);
    expect(navigation).toHaveClass("backdrop-blur-lg");

    window.scrollY = 0;
    fireEvent.scroll(window);
    expect(navigation).not.toHaveClass("backdrop-blur-lg");
  });
});
