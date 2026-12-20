import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axe } from "vitest-axe";
import MyMusicPage from "../page";

const pushMock = vi.fn();
const { contentState } = vi.hoisted(() => ({ contentState: { shouldThrow: false } }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("next/dynamic", () => ({
  default: () => {
    return function MockMyMusicContent() {
      if (contentState.shouldThrow) {
        throw new Error("Failed to load albums");
      }
      return <div data-testid="my-music-content">My music content</div>;
    };
  },
}));

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MyMusicPage />
    </QueryClientProvider>
  );
}

describe("MyMusicPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    contentState.shouldThrow = false;
  });

  it("renders the breadcrumb navigation with the active My Music item", () => {
    renderPage();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
    expect(screen.getByText("My Music")).toBeInTheDocument();
  });

  it("renders the Add Music action button", () => {
    renderPage();
    expect(screen.getByRole("button", { name: /add music/i })).toBeInTheDocument();
  });

  it("navigates to the upload page when Add Music is clicked", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: /add music/i }));

    expect(pushMock).toHaveBeenCalledWith("/dashboard/upload-music");
  });

  it("renders the music content within the error boundary (happy path)", () => {
    renderPage();
    expect(screen.getByTestId("my-music-content")).toBeInTheDocument();
  });

  it("renders the error boundary fallback when the music content fails to load (error path)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    contentState.shouldThrow = true;

    renderPage();

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Failed to load your music library")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = renderPage();
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
