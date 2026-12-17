import "@testing-library/jest-dom/vitest";
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import MobileMenu from "./MobileMenu";

// framer-motion: render plain elements so enter/exit is synchronous in jsdom
vi.mock("framer-motion", () => {
  const strip = (props: Record<string, unknown>) => {
    const rest = { ...props };
    for (const key of ["variants", "initial", "animate", "exit"]) delete rest[key];
    return rest;
  };
  const motion = new Proxy(
    {},
    {
      get: (_t, tag: string) =>
        function MotionEl(props: Record<string, unknown>) {
          return React.createElement(tag, strip(props));
        },
    }
  );
  return {
    motion,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

vi.mock("next/image", () => ({
  default: ({ src, alt, height, width, onError }: Record<string, never>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} height={height} width={width} onError={onError} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    onClick,
    children,
    className,
  }: {
    href: string;
    onClick?: (e: React.MouseEvent) => void;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
    >
      {children}
    </a>
  ),
}));

describe("MobileMenu", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("states", () => {
    it("renders nothing when closed", () => {
      const { container } = render(<MobileMenu isOpen={false} onClose={vi.fn()} />);
      expect(container).toBeEmptyDOMElement();
      expect(screen.queryByRole("button", { name: "Close menu" })).not.toBeInTheDocument();
    });

    it("renders logo, close button and both links when open", () => {
      render(<MobileMenu isOpen onClose={vi.fn()} />);
      expect(screen.getByAltText("AudioBlocks Logo")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Close menu" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "For Artists" })).toHaveAttribute(
        "href",
        "/artist-portal"
      );
      expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/login");
    });

    it("removes the menu when isOpen flips to false", () => {
      const { rerender } = render(<MobileMenu isOpen onClose={vi.fn()} />);
      expect(screen.getByRole("link", { name: "For Artists" })).toBeInTheDocument();
      rerender(<MobileMenu isOpen={false} onClose={vi.fn()} />);
      expect(screen.queryByRole("link", { name: "For Artists" })).not.toBeInTheDocument();
    });

    it("keeps the menu usable if the logo image fails to load (error path)", () => {
      render(<MobileMenu isOpen onClose={vi.fn()} />);
      fireEvent.error(screen.getByAltText("AudioBlocks Logo"));
      expect(screen.getByRole("link", { name: "For Artists" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /sign in/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Close menu" })).toBeInTheDocument();
    });
  });

  describe("interactions", () => {
    it("calls onClose when the close button is clicked", async () => {
      const onClose = vi.fn();
      render(<MobileMenu isOpen onClose={onClose} />);
      await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when 'For Artists' is clicked", async () => {
      const onClose = vi.fn();
      render(<MobileMenu isOpen onClose={onClose} />);
      await userEvent.click(screen.getByRole("link", { name: "For Artists" }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when 'Sign in' is clicked", async () => {
      const onClose = vi.fn();
      render(<MobileMenu isOpen onClose={onClose} />);
      await userEvent.click(screen.getByRole("link", { name: /sign in/i }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("does not call onClose on mount or when closed", () => {
      const onClose = vi.fn();
      const { rerender } = render(<MobileMenu isOpen onClose={onClose} />);
      rerender(<MobileMenu isOpen={false} onClose={onClose} />);
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe("keyboard access", () => {
    it("tabs through close button, For Artists, then Sign in", async () => {
      const user = userEvent.setup();
      render(<MobileMenu isOpen onClose={vi.fn()} />);
      await user.tab();
      expect(screen.getByRole("button", { name: "Close menu" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("link", { name: "For Artists" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("link", { name: /sign in/i })).toHaveFocus();
    });

    it("closes with Enter and Space on the close button", async () => {
      const onClose = vi.fn();
      const user = userEvent.setup();
      render(<MobileMenu isOpen onClose={onClose} />);
      screen.getByRole("button", { name: "Close menu" }).focus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");
      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it("activates a link with Enter and closes the menu", async () => {
      const onClose = vi.fn();
      const user = userEvent.setup();
      render(<MobileMenu isOpen onClose={onClose} />);
      screen.getByRole("link", { name: "For Artists" }).focus();
      await user.keyboard("{Enter}");
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("accessibility", () => {
    it("close button has an accessible name and logo has alt text", () => {
      render(<MobileMenu isOpen onClose={vi.fn()} />);
      expect(screen.getByRole("button", { name: "Close menu" })).toHaveAccessibleName("Close menu");
      expect(screen.getByRole("img", { name: "AudioBlocks Logo" })).toBeInTheDocument();
    });

    it("has no axe violations when open", async () => {
      const { container } = render(<MobileMenu isOpen onClose={vi.fn()} />);
      const results = await axe(container, { rules: { "color-contrast": { enabled: false } } });
      expect(results.violations).toEqual([]);
    });
  });
});
