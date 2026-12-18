import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";

// --- Module mocks ---

const mockIsAdminSession = vi.fn(() => true);
vi.mock("@/utils/jwt", () => ({
  isAdminSession: () => mockIsAdminSession(),
}));

const mockRefetch = vi.fn();
const mockUseSearchArtists = vi.fn();

vi.mock("@/services/artistDirectoryService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/artistDirectoryService")>();
  return {
    ...actual,
    default: () => ({ useSearchArtists: mockUseSearchArtists }),
  };
});

vi.mock("@/hooks/useDebouncedValue", () => ({
  useDebouncedValue: (value: string) => value,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("lucide-react", () => ({
  Search: () => null,
  UserRound: () => null,
  X: () => <span data-testid="icon-x" />,
}));

vi.mock("@/components/Breadcrumb", () => ({
  default: () => <nav aria-label="Breadcrumb" />,
}));

vi.mock("@/components/shared/EmptyState", () => ({
  default: ({ title, description }: { title: string; description: string }) => (
    <div>
      <p>{title}</p>
      <p>{description}</p>
    </div>
  ),
}));

vi.mock("@/components/shared/ErrorState", () => ({
  default: ({
    title,
    onRetry,
  }: {
    title: string;
    description: string;
    retryLabel: string;
    onRetry: () => void;
  }) => (
    <div>
      <p>{title}</p>
      <button onClick={onRetry}>Retry</button>
    </div>
  ),
}));

vi.mock("@/components/shared/Skeleton", () => ({
  SkeletonList: ({ ariaLabel }: { ariaLabel: string }) => (
    <div aria-label={ariaLabel} />
  ),
}));

vi.mock("@/utils/date", () => ({
  formatDate: (_d: Date, _preset: string) => "Jan 1, 2024",
}));

// ---

const MOCK_ARTISTS = [
  {
    id: "1",
    name: "Ada Okafor",
    handle: "ada",
    email: "ada@example.com",
    walletAddress: "GABC",
    status: "verified" as const,
    joinedAt: "2024-01-01",
    trackCount: 5,
    followerCount: 100,
  },
  {
    id: "2",
    name: "Kofi Ansa",
    handle: "kofi",
    email: "kofi@example.com",
    walletAddress: "GXYZ",
    status: "pending" as const,
    joinedAt: "2024-02-01",
    trackCount: 2,
    followerCount: 40,
  },
];

function happyState(overrides = {}) {
  return {
    data: { data: MOCK_ARTISTS, meta: { total: 2, page: 1, limit: 20 } },
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: mockRefetch,
    ...overrides,
  };
}

beforeEach(() => {
  mockIsAdminSession.mockReturnValue(true);
  mockUseSearchArtists.mockReturnValue(happyState());
  vi.clearAllMocks();
});

describe("ArtistSearch", () => {
  it("shows a loading skeleton while artists are being fetched", async () => {
    mockUseSearchArtists.mockReturnValue(
      happyState({ isLoading: true, isFetching: true, data: undefined })
    );
    render(<ArtistSearch />);

    await waitFor(() => {
      expect(screen.getByLabelText(/loading artists/i)).toBeInTheDocument();
    });
  });

  it("shows the access-denied message for non-admins", async () => {
    mockIsAdminSession.mockReturnValue(false);
    render(<ArtistSearch />);

    await waitFor(() => {
      expect(screen.getByText(/admin access required/i)).toBeInTheDocument();
    });
  });

  it("renders the search form and artist list for admins", async () => {
    render(<ArtistSearch />);

    await waitFor(() => {
      expect(screen.getByRole("search", { name: /artist directory search/i })).toBeInTheDocument();
    });

    expect(screen.getByText("Ada Okafor")).toBeInTheDocument();
    expect(screen.getByText("Kofi Ansa")).toBeInTheDocument();
  });

  it("shows the total artist count in the status region", async () => {
    render(<ArtistSearch />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("2 artists found");
    });
  });

  it("filters artists via the search input", async () => {
    const user = userEvent.setup();
    render(<ArtistSearch />);

    await waitFor(() => screen.getByRole("search", { name: /artist directory search/i }));

    const input = screen.getByPlaceholderText(/search by name/i);
    await user.type(input, "ada");

    expect(mockUseSearchArtists).toHaveBeenCalledWith(
      expect.objectContaining({ query: "ada" }),
      true
    );
  });

  it("shows a clear button when the search input has text and clears it", async () => {
    const user = userEvent.setup();
    render(<ArtistSearch />);

    await waitFor(() => screen.getByRole("search", { name: /artist directory search/i }));

    const input = screen.getByPlaceholderText(/search by name/i);
    await user.type(input, "ada");

    const clearBtn = screen.getByRole("button", { name: /clear artist search/i });
    expect(clearBtn).toBeInTheDocument();

    await user.click(clearBtn);
    expect(input).toHaveValue("");
  });

  it("renders the error state with a retry button when the query fails", async () => {
    mockUseSearchArtists.mockReturnValue(
      happyState({ isError: true, data: undefined })
    );
    render(<ArtistSearch />);

    await waitFor(() => {
      expect(screen.getByText(/unable to load artists/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(mockRefetch).toHaveBeenCalledOnce();
  });

  it("renders the empty state when no artists match the query", async () => {
    mockUseSearchArtists.mockReturnValue(
      happyState({ data: { data: [], meta: { total: 0, page: 1, limit: 20 } } })
    );
    render(<ArtistSearch />);

    await waitFor(() => {
      expect(screen.getByText(/no artists found/i)).toBeInTheDocument();
    });
  });

  it("artist list items link to the correct profile URL", async () => {
    render(<ArtistSearch />);

    await waitFor(() => screen.getByText("Ada Okafor"));

    const link = screen.getByRole("link", { name: /ada okafor/i });
    expect(link).toHaveAttribute("href", "/artist/ada");
  });

  it("changes the status filter via the select control", async () => {
    const user = userEvent.setup();
    render(<ArtistSearch />);

    await waitFor(() => screen.getByRole("search", { name: /artist directory search/i }));

    const select = screen.getByRole("combobox", { name: /status/i });
    await user.selectOptions(select, "verified");

    expect(mockUseSearchArtists).toHaveBeenCalledWith(
      expect.objectContaining({ status: "verified" }),
      true
    );
  });
});

// Lazy import after mocks are set up
import ArtistSearch from "./ArtistSearch";
