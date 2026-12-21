"use client";

import { useState } from "react";
import { X } from "lucide-react";

const AVAILABLE_GENRES = [
  "Afrobeats",
  "Amapiano",
  "Blues",
  "Classical",
  "Country",
  "Electronic",
  "Gospel",
  "Hip-Hop",
  "Jazz",
  "Latin",
  "Pop",
  "R&B",
  "Reggae",
  "Rock",
  "Soul",
];

export interface GenreTagSelectorProps {
  /** Currently selected genres. */
  value?: string[];
  /** Maximum number of genres the user may select (default: 3). */
  maxSelections?: number;
  /** Called with the new selection every time it changes. */
  onChange?: (genres: string[]) => void;
}

/**
 * Lets users pick music genres by toggling pill-shaped tags.
 * Selected genres appear above the available list as removable chips.
 */
export default function GenreTagSelector({
  value,
  maxSelections = 3,
  onChange,
}: GenreTagSelectorProps) {
  const [internalSelected, setInternalSelected] = useState<string[]>([]);
  const isControlled = value !== undefined;
  const selected = isControlled ? value : internalSelected;

  const updateSelected = (next: string[]) => {
    if (!isControlled) setInternalSelected(next);
    onChange?.(next);
  };

  const toggleGenre = (genre: string) => {
    if (selected.includes(genre)) {
      updateSelected(selected.filter((g) => g !== genre));
    } else if (selected.length < maxSelections) {
      updateSelected([...selected, genre]);
    }
  };

  const removeGenre = (genre: string) => {
    updateSelected(selected.filter((g) => g !== genre));
  };

  const isAtMax = selected.length >= maxSelections;

  return (
    <div aria-label="Genre selector">
      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2" aria-label="Selected genres">
          {selected.map((genre) => (
            <span
              key={genre}
              className="flex items-center gap-1 rounded-full bg-[#D2045B] px-3 py-1 text-xs font-medium text-white"
            >
              {genre}
              <button
                type="button"
                onClick={() => removeGenre(genre)}
                aria-label={`Remove ${genre}`}
                className="ml-0.5 rounded-full p-0.5 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      {isAtMax && (
        <p className="mb-2 text-xs text-[#A3A3A3]" role="status">
          Maximum of {maxSelections} genres selected.
        </p>
      )}

      {/* Available genre tags */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Available genres">
        {AVAILABLE_GENRES.map((genre) => {
          const isSelected = selected.includes(genre);
          const isDisabled = isAtMax && !isSelected;
          return (
            <button
              key={genre}
              type="button"
              onClick={() => toggleGenre(genre)}
              disabled={isDisabled}
              aria-pressed={isSelected}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D2045B] ${
                isSelected
                  ? "border-[#D2045B] bg-[#D2045B]/20 text-[#D2045B]"
                  : "border-[#2E2E2E] bg-[#111111] text-[#A3A3A3] hover:border-[#885FA8] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              }`}
            >
              {genre}
            </button>
          );
        })}
      </div>
    </div>
  );
}
