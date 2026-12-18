import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

import Experience from "@/components/common/home/Experience";

describe("Experience", () => {
  it("renders the heading copy", () => {
    render(<Experience />);
    expect(screen.getByText(/upgrade/i)).toBeInTheDocument();
    expect(screen.getByText(/with audioblocks/i)).toBeInTheDocument();
  });

  it("renders the subtitle", () => {
    render(<Experience />);
    expect(screen.getByText(/no more passive listening/i)).toBeInTheDocument();
  });

  it("renders the Stream Now button and Join Waitlist link", () => {
    render(<Experience />);
    expect(screen.getByRole("button", { name: /stream now/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /join waitlist/i })).toBeInTheDocument();
  });

  it("navigates to /login when Stream Now is clicked", async () => {
    const { getByRole } = render(<Experience />);
    getByRole("button", { name: /stream now/i }).click();
    expect(mockPush).toHaveBeenCalledWith("/login");
  });
});
