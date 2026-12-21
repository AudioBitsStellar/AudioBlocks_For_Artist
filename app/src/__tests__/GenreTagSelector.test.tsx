import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import GenreTagSelector from "@/components/GenreTagSelector";

// ── Happy path ────────────────────────────────────────────────────────────────

describe("GenreTagSelector – happy path", () => {
  it("renders the available genres list", () => {
    render(<GenreTagSelector />);

    expect(screen.getByRole("button", { name: /pop/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /hip-hop/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /jazz/i })).toBeInTheDocument();
  });

  it("marks genre buttons as not pressed by default", () => {
    render(<GenreTagSelector />);

    const popBtn = screen.getByRole("button", { name: /^pop$/i });
    expect(popBtn).toHaveAttribute("aria-pressed", "false");
  });

  it("selects a genre when its button is clicked", () => {
    render(<GenreTagSelector />);

    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));

    expect(screen.getByRole("button", { name: /^pop$/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("calls onChange with the updated selection on each toggle", () => {
    const onChange = vi.fn();
    render(<GenreTagSelector onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));
    expect(onChange).toHaveBeenLastCalledWith(["Pop"]);

    fireEvent.click(screen.getByRole("button", { name: /^jazz$/i }));
    expect(onChange).toHaveBeenLastCalledWith(["Pop", "Jazz"]);
  });

  it("shows the selected genre as a removable chip", () => {
    render(<GenreTagSelector />);
    fireEvent.click(screen.getByRole("button", { name: /^rock$/i }));

    expect(screen.getByRole("button", { name: /remove rock/i })).toBeInTheDocument();
  });

  it("deselects a genre when clicking its remove chip button", () => {
    render(<GenreTagSelector />);
    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));

    fireEvent.click(screen.getByRole("button", { name: /remove pop/i }));

    expect(
      screen.getByRole("button", { name: /^pop$/i })
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: /remove pop/i })).not.toBeInTheDocument();
  });

  it("works as a controlled component – respects the value prop", () => {
    render(<GenreTagSelector value={["Jazz", "Blues"]} />);

    expect(screen.getByRole("button", { name: /^jazz$/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^blues$/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: /^pop$/i })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });
});

// ── Max-selection edge case ───────────────────────────────────────────────────

describe("GenreTagSelector – max selections edge case", () => {
  it("disables unselected genres once the maximum is reached", () => {
    render(<GenreTagSelector maxSelections={2} />);

    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^jazz$/i }));

    // A third unselected genre should now be disabled.
    expect(screen.getByRole("button", { name: /^rock$/i })).toBeDisabled();
  });

  it("shows a 'maximum selected' status message at max capacity", () => {
    render(<GenreTagSelector maxSelections={1} />);

    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/maximum of 1 genres selected/i);
  });

  it("allows re-selection after removing a genre from a full set", () => {
    render(<GenreTagSelector maxSelections={1} />);

    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));
    fireEvent.click(screen.getByRole("button", { name: /remove pop/i }));

    // Rock should be selectable again.
    const rockBtn = screen.getByRole("button", { name: /^rock$/i });
    expect(rockBtn).not.toBeDisabled();
    fireEvent.click(rockBtn);
    expect(rockBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("does not add more genres than maxSelections allows", () => {
    const onChange = vi.fn();
    render(<GenreTagSelector maxSelections={2} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /^pop$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^jazz$/i }));
    // Third click should be blocked (button is disabled).
    fireEvent.click(screen.getByRole("button", { name: /^rock$/i }));

    // onChange should only have been called twice.
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(["Pop", "Jazz"]);
  });
});

// ── Keyboard / accessibility ──────────────────────────────────────────────────

describe("GenreTagSelector – keyboard access", () => {
  it("genre buttons are keyboard-focusable", () => {
    render(<GenreTagSelector />);

    const popBtn = screen.getByRole("button", { name: /^pop$/i });
    popBtn.focus();
    expect(popBtn).toHaveFocus();
  });

  it("remove-chip button is keyboard-focusable after selection", () => {
    render(<GenreTagSelector />);
    fireEvent.click(screen.getByRole("button", { name: /^jazz$/i }));

    const removeBtn = screen.getByRole("button", { name: /remove jazz/i });
    removeBtn.focus();
    expect(removeBtn).toHaveFocus();
  });

  it("renders an accessible group label for the available genres list", () => {
    render(<GenreTagSelector />);

    expect(
      screen.getByRole("group", { name: /available genres/i })
    ).toBeInTheDocument();
  });

  it("renders an accessible label for the selected genres area", () => {
    render(<GenreTagSelector />);
    fireEvent.click(screen.getByRole("button", { name: /^blues$/i }));

    expect(screen.getByLabelText(/selected genres/i)).toBeInTheDocument();
  });
});
