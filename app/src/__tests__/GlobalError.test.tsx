import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import * as Sentry from "@sentry/nextjs";
import GlobalError from "@/app/global-error";

vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
}));

function errorFixture(digest?: string) {
  return Object.assign(new Error("fatal render failure"), digest ? { digest } : {});
}

describe("GlobalError", () => {
  it("reports the error to Sentry on mount", async () => {
    const error = errorFixture("digest-123");
    render(<GlobalError error={error} reset={vi.fn()} />);

    await waitFor(() => expect(Sentry.captureException).toHaveBeenCalledWith(error));
  });

  it("renders the branded error page with the error reference", () => {
    render(<GlobalError error={errorFixture("digest-123")} reset={vi.fn()} />);

    expect(screen.getByRole("heading", { name: /unexpected error/i })).toBeInTheDocument();
    expect(screen.getByText("Reference: digest-123")).toBeInTheDocument();
  });

  it("omits the reference line when the error has no digest", () => {
    render(<GlobalError error={errorFixture()} reset={vi.fn()} />);

    expect(screen.queryByText(/^Reference:/)).not.toBeInTheDocument();
  });

  it("calls reset when the retry button is clicked", () => {
    const reset = vi.fn();
    render(<GlobalError error={errorFixture()} reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("links back to the dashboard and home", () => {
    render(<GlobalError error={errorFixture()} reset={vi.fn()} />);

    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
  });
});
