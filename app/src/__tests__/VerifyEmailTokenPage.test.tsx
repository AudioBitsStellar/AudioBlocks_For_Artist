import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";

const { replace, push, verifyEmailTokenMock, invalidateQueries } = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  verifyEmailTokenMock: vi.fn(),
  invalidateQueries: vi.fn(async () => undefined),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
  useParams: () => ({ token: "a-verification-token" }),
}));

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient: () => ({ invalidateQueries }),
}));

vi.mock("@/services/emailVerificationService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/emailVerificationService")>();
  return { ...actual, verifyEmailToken: verifyEmailTokenMock };
});

import VerifyEmailTokenPage from "@/app/verify-email/[token]/page";

describe("VerifyEmailTokenPage render and accessibility (#967)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("verifying (loading) state", () => {
    it("shows a single heading and the loading indicator, deferring the result", () => {
      verifyEmailTokenMock.mockReturnValue(new Promise(() => {})); // never resolves
      render(<VerifyEmailTokenPage />);

      expect(
        screen.getByRole("heading", { level: 1, name: /verifying your email/i })
      ).toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    });

    it("has no accessibility violations while verifying", async () => {
      verifyEmailTokenMock.mockReturnValue(new Promise(() => {}));
      const { container } = render(<VerifyEmailTokenPage />);

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("verified (happy path) state", () => {
    it("shows the success heading, confirmation copy and a dashboard CTA", async () => {
      verifyEmailTokenMock.mockResolvedValueOnce({ ok: true });
      render(<VerifyEmailTokenPage />);

      expect(
        await screen.findByRole("heading", { level: 1, name: /your email is verified/i })
      ).toBeInTheDocument();
      expect(screen.getByText(/artist workspace is ready/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /continue to dashboard/i })).toBeInTheDocument();
    });

    it("has no accessibility violations once verified", async () => {
      verifyEmailTokenMock.mockResolvedValueOnce({ ok: true });
      const { container } = render(<VerifyEmailTokenPage />);

      await screen.findByRole("heading", { level: 1, name: /your email is verified/i });

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("invalid or expired token (error path) state", () => {
    it("shows the error heading and a link back to login", async () => {
      verifyEmailTokenMock.mockResolvedValueOnce({ ok: false, reason: "invalid_or_expired" });
      render(<VerifyEmailTokenPage />);

      expect(
        await screen.findByRole("heading", { level: 1, name: /this link can.t be used/i })
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /log in/i })).toHaveAttribute("href", "/login");
    });

    it("has no accessibility violations on the invalid-link state", async () => {
      verifyEmailTokenMock.mockResolvedValueOnce({ ok: false, reason: "invalid_or_expired" });
      const { container } = render(<VerifyEmailTokenPage />);

      await screen.findByRole("heading", { level: 1, name: /this link can.t be used/i });

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("backend unavailable (edge case) state", () => {
    it("shows the unavailable heading and a retry button", async () => {
      verifyEmailTokenMock.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
      render(<VerifyEmailTokenPage />);

      expect(
        await screen.findByRole("heading", { level: 1, name: /we couldn.t verify your email/i })
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
    });

    it("has no accessibility violations on the unavailable state", async () => {
      verifyEmailTokenMock.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
      const { container } = render(<VerifyEmailTokenPage />);

      await screen.findByRole("heading", { level: 1, name: /we couldn.t verify your email/i });

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("live region announcement", () => {
    it("wraps the status card in an aria-live polite region so screen readers hear transitions", () => {
      verifyEmailTokenMock.mockReturnValue(new Promise(() => {}));
      render(<VerifyEmailTokenPage />);

      const heading = screen.getByRole("heading", { level: 1, name: /verifying your email/i });
      const liveRegion = heading.closest('[aria-live="polite"]');
      expect(liveRegion).not.toBeNull();
    });
  });
});
