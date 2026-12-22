"use client";

/**
 * Shown in place of listener analytics charts when data is not yet available
 * (e.g. the artist has no streams or the feature is behind a flag).
 */
export default function ListenerAnalyticsUnavailable() {
  return (
    <div
      role="status"
      aria-label="Listener analytics unavailable"
      className="flex flex-col items-center justify-center rounded-xl border border-[#1F1F1F] bg-[#111111] px-6 py-12 text-center"
    >
      <p className="text-sm font-medium text-[#A3A3A3]">
        Listener analytics are not yet available.
      </p>
      <p className="mt-1 text-xs text-[#6F6F6F]">
        Start sharing your music to see detailed listener insights here.
      </p>
    </div>
  );
}

export { ListenerAnalyticsUnavailable };
