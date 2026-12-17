import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProfilePreview, type ArtistProfileData } from "@/components/artist/ProfilePreview";

/**
 * Component tests for ProfilePreview (issue #912): the component starts in
 * editing mode, the fan preview renders the artist's profile data, and the
 * toggle works from the keyboard. A profile without a name or bio is the
 * incomplete-data edge case.
 */

const artistData: ArtistProfileData = { name: "Sora Vale", bio: "Ambient producer from Lagos." };

function renderProfilePreview(data: ArtistProfileData = artistData) {
  return render(<ProfilePreview artistData={data} />);
}

describe("ProfilePreview (#912)", () => {
  it("starts in editing mode and hides the fan preview", () => {
    renderProfilePreview();

    expect(
      screen.getByText("Editing Mode - Use the form below to update your profile.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Preview as Fan" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sora Vale" })).not.toBeInTheDocument();
  });

  it("previews the profile as a fan would see it and exits again", async () => {
    const user = userEvent.setup();
    renderProfilePreview();

    await user.click(screen.getByRole("button", { name: "Preview as Fan" }));

    expect(screen.getByRole("heading", { name: "Sora Vale" })).toBeInTheDocument();
    expect(screen.getByText("Ambient producer from Lagos.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top Tracks" })).toBeInTheDocument();
    expect(screen.queryByText(/Editing Mode/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Exit Preview" }));

    expect(screen.getByText(/Editing Mode/i)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sora Vale" })).not.toBeInTheDocument();
  });

  it("toggles the fan preview from the keyboard", async () => {
    const user = userEvent.setup();
    renderProfilePreview();

    const toggle = screen.getByRole("button", { name: "Preview as Fan" });
    toggle.focus();
    await user.keyboard("{Enter}");

    expect(screen.getByRole("heading", { name: "Sora Vale" })).toBeInTheDocument();
  });

  it("renders the fan preview for an artist without a name or bio", async () => {
    const user = userEvent.setup();
    renderProfilePreview({});

    await user.click(screen.getByRole("button", { name: "Preview as Fan" }));

    expect(screen.getByRole("heading", { name: "Top Tracks" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exit Preview" })).toBeInTheDocument();
  });
});
