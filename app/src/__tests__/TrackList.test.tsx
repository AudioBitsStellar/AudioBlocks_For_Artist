import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TrackList, type TrackListItem } from "@/components/artist/TrackList";

/**
 * Component tests for TrackList (issue #913): published and archived tracks
 * render their status, only archived tracks offer republishing, and an empty
 * or incomplete list still renders safely.
 */

const tracks: TrackListItem[] = [
  { id: "track-1", title: "Golden Skies", archived: false },
  { id: "track-2", title: "Velvet Sky", archived: true },
];

function renderTrackList(list: TrackListItem[] = tracks) {
  const onUnarchive = vi.fn();
  const view = render(<TrackList tracks={list} onUnarchive={onUnarchive} />);
  return { onUnarchive, container: view.container };
}

describe("TrackList (#913)", () => {
  it("renders each track with its publication status", () => {
    renderTrackList();

    expect(screen.getByRole("heading", { name: "Golden Skies" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Velvet Sky" })).toBeInTheDocument();
    expect(screen.getByText("Published")).toBeInTheDocument();
    expect(screen.getByText("Archived")).toBeInTheDocument();
  });

  it("offers republishing only for archived tracks and reports the track id", async () => {
    const user = userEvent.setup();
    const { onUnarchive } = renderTrackList();

    const buttons = screen.getAllByRole("button", { name: "Republish" });
    expect(buttons).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Republish" }));
    expect(onUnarchive).toHaveBeenCalledTimes(1);
    expect(onUnarchive).toHaveBeenCalledWith("track-2");
  });

  it("republishes via the keyboard", async () => {
    const user = userEvent.setup();
    const { onUnarchive } = renderTrackList([
      { id: "track-2", title: "Velvet Sky", archived: true },
    ]);

    const republish = screen.getByRole("button", { name: "Republish" });
    republish.focus();
    await user.keyboard("{Enter}");

    expect(onUnarchive).toHaveBeenCalledWith("track-2");
  });

  it("renders an empty list without any track rows", () => {
    const { container } = renderTrackList([]);
    // The empty edge case keeps the wrapper but renders no track rows.
    expect(container.textContent).toBe("");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("still shows the status of a track that has no title", () => {
    renderTrackList([{ id: "track-3", archived: false }]);

    const row = screen.getByText("Published").closest("div");
    expect(within(row as HTMLElement).queryByRole("button")).not.toBeInTheDocument();
  });
});
