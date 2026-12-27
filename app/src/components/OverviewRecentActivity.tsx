"use client";

import useOverviewServices, { type StatsWindow } from "@/services/overviewService";
import { formatDate } from "@/utils/date";

export default function OverviewRecentActivity({ window }: { window: StatsWindow }) {
  const { data, isLoading, isError, refetch } = useOverviewServices().useGetRecentActivity(window);
  return (
    <section aria-label="Recent activity" className="rounded-lg border border-border p-6">
      <h2 className="text-lg font-semibold text-text mb-3">Recent activity</h2>
      {isLoading ? (
        <p role="status">Loading recent activity…</p>
      ) : isError ? (
        <div className="text-text-muted">
          <p>Recent activity is unavailable.</p>
          <button type="button" onClick={() => refetch()} className="mt-2 text-primary">
            Retry activity
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-text-muted mb-3">
            Your recent actions on AudioBlocks (up to 90 days).
          </p>
          {data?.data.length ? (
            <ul className="space-y-2 text-text-muted">
              {data.data.map((item) => (
                <li key={item.id}>
                  <span>{item.actionType.replace(/_/g, " ")}</span>
                  {" · "}
                  <time dateTime={item.createdAt}>
                    {formatDate(item.createdAt, "full")}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted">No activity in this period.</p>
          )}
        </>
      )}
    </section>
  );
}
