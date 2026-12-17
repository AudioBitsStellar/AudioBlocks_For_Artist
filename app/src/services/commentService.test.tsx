import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { axe } from "vitest-axe";
import type { ReactNode } from "react";

import useCommentServices, {
  COMMENTS_QUERY_KEY,
  type CreateCommentPayloadExtended,
} from "@/services/commentService";
import { DASHBOARD_COMMENT_ENDPOINTS } from "@/api/api-endpoint";
import { DASHBOARD_QUERY_KEYS } from "@/api/cachePolicy";

const client = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock("@/api/axios", () => ({
  createApiClient: vi.fn(async () => client),
}));

let queryClient: QueryClient;

function wrapper(ui: ReactNode) {
  return <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>;
}

function Status({ q }: { q: { isLoading: boolean; isError: boolean; data?: unknown } }) {
  if (q.isLoading) return <p role="status">Loading comments</p>;
  if (q.isError) return <p role="alert">Failed to load comments</p>;
  if (!q.data) return <p>No comments</p>;
  return <p>Comments loaded</p>;
}

function AllComments({ enabled = true }: { enabled?: boolean }) {
  const { useGetComments } = useCommentServices();
  return <Status q={useGetComments(enabled)} />;
}

function SongComments({ songId, enabled = true }: { songId: string; enabled?: boolean }) {
  const { useGetSongComments } = useCommentServices();
  return <Status q={useGetSongComments(songId, enabled)} />;
}

function Composer({ extra = {} }: { extra?: Partial<CreateCommentPayloadExtended> }) {
  const { useCreateComment } = useCommentServices();
  const create = useCreateComment();
  return (
    <section aria-label="Composer">
      <label htmlFor="c">Comment</label>
      <input id="c" />
      <button
        type="button"
        onClick={() =>
          create.mutate({
            comment: (document.getElementById("c") as HTMLInputElement).value,
            ...extra,
          } as CreateCommentPayloadExtended)
        }
      >
        Post comment
      </button>
      {create.isError && <p role="alert">Failed to post comment</p>}
      {create.isSuccess && <p role="status">Posted</p>}
    </section>
  );
}

beforeEach(() => {
  client.get.mockReset();
  client.post.mockReset();
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
});

describe("COMMENTS_QUERY_KEY", () => {
  it("is the dashboard comments key", () => {
    expect(COMMENTS_QUERY_KEY).toEqual(DASHBOARD_QUERY_KEYS.comments);
  });
});

describe("useGetComments", () => {
  it("shows loading, then loaded, and hits the list endpoint", async () => {
    client.get.mockResolvedValue({ data: { comments: [] } });
    render(wrapper(<AllComments />));
    expect(screen.getByRole("status")).toHaveTextContent("Loading comments");
    expect(await screen.findByText("Comments loaded")).toBeInTheDocument();
    expect(client.get).toHaveBeenCalledWith(DASHBOARD_COMMENT_ENDPOINTS.LIST);
  });

  it("shows an error state when the request fails", async () => {
    client.get.mockRejectedValue(new Error("boom"));
    render(wrapper(<AllComments />));
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load comments");
  });

  it("does not fetch when disabled (empty state)", async () => {
    render(wrapper(<AllComments enabled={false} />));
    expect(screen.getByText("No comments")).toBeInTheDocument();
    expect(client.get).not.toHaveBeenCalled();
  });
});

describe("useGetSongComments", () => {
  it("fetches the song endpoint when songId is given", async () => {
    client.get.mockResolvedValue({ data: { comments: [] } });
    render(wrapper(<SongComments songId="s1" />));
    expect(await screen.findByText("Comments loaded")).toBeInTheDocument();
    expect(client.get).toHaveBeenCalledWith(DASHBOARD_COMMENT_ENDPOINTS.SONG_COMMENTS("s1"));
  });

  it("does not fetch when songId is empty (edge case)", () => {
    render(wrapper(<SongComments songId="" />));
    expect(screen.getByText("No comments")).toBeInTheDocument();
    expect(client.get).not.toHaveBeenCalled();
  });
});

describe("useCreateComment", () => {
  it("posts JSON with isArtist defaulting to true (keyboard only)", async () => {
    client.post.mockResolvedValue({ data: { id: "1" } });
    const user = userEvent.setup();
    render(wrapper(<Composer />));

    await user.tab();
    expect(screen.getByRole("textbox", { name: "Comment" })).toHaveFocus();
    await user.keyboard("hello");
    await user.tab();
    expect(screen.getByRole("button", { name: "Post comment" })).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(await screen.findByRole("status")).toHaveTextContent("Posted");
    expect(client.post).toHaveBeenCalledWith(DASHBOARD_COMMENT_ENDPOINTS.CREATE, {
      comment: "hello",
      isArtist: true,
      parentId: undefined,
    });
  });

  it("posts multipart to the song endpoint when an attachment is given", async () => {
    client.post.mockResolvedValue({ data: { id: "2" } });
    const file = new File(["x"], "a.png", { type: "image/png" });
    const user = userEvent.setup();
    render(
      wrapper(
        <Composer
          extra={{ songId: "s1", attachment: file, parentId: "p9", isArtist: false } as never}
        />
      )
    );

    await user.type(screen.getByRole("textbox", { name: "Comment" }), "hi");
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    await waitFor(() => expect(client.post).toHaveBeenCalled());
    const [endpoint, body, config] = client.post.mock.calls[0];
    expect(endpoint).toBe(DASHBOARD_COMMENT_ENDPOINTS.CREATE_SONG_COMMENT("s1"));
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("comment")).toBe("hi");
    expect((body as FormData).get("attachment")).toBeInstanceOf(File);
    expect((body as FormData).get("parentId")).toBe("p9");
    expect((body as FormData).has("isArtist")).toBe(false);
    expect(config).toEqual({ headers: { "Content-Type": "multipart/form-data" } });
  });

  it("invalidates the comments and song-comments queries on success", async () => {
    client.post.mockResolvedValue({ data: { id: "3" } });
    const spy = vi.spyOn(queryClient, "invalidateQueries");
    const user = userEvent.setup();
    render(wrapper(<Composer extra={{ songId: "s1" }} />));

    await user.click(screen.getByRole("button", { name: "Post comment" }));
    await screen.findByText("Posted");

    expect(spy).toHaveBeenCalledWith({ queryKey: COMMENTS_QUERY_KEY });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["song-comments", "s1"] });
  });

  it("surfaces an error and does not invalidate when the post fails", async () => {
    client.post.mockRejectedValue(new Error("nope"));
    const spy = vi.spyOn(queryClient, "invalidateQueries");
    const user = userEvent.setup();
    render(wrapper(<Composer />));

    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to post comment");
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("accessibility", () => {
  it("harness has no axe violations", async () => {
    const { container } = render(wrapper(<Composer />));
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });
});
