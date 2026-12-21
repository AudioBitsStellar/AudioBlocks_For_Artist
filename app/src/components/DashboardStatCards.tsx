"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export interface StatCardData {
  title: string;
  value: string;
  change?: number;
  changeLabel?: string;
  loading?: boolean;
  error?: string;
}

interface StatCardProps extends StatCardData {}

function TrendIcon({ change }: { change: number }) {
  if (change > 0) return <TrendingUp className="h-4 w-4 text-green-400" aria-hidden="true" />;
  if (change < 0) return <TrendingDown className="h-4 w-4 text-red-400" aria-hidden="true" />;
  return <Minus className="h-4 w-4 text-[#A3A3A3]" aria-hidden="true" />;
}

function StatCardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading stat"
      className="rounded-xl border border-[#1F1F1F] bg-[#111111] p-5"
    >
      <div className="mb-3 h-4 w-2/3 animate-pulse rounded bg-[#2A2A2A]" aria-hidden="true" />
      <div className="h-7 w-1/2 animate-pulse rounded bg-[#2A2A2A]" aria-hidden="true" />
    </div>
  );
}

function StatCard({ title, value, change, changeLabel, loading, error }: StatCardProps) {
  if (loading) return <StatCardSkeleton />;

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-900/40 bg-[#111111] p-5"
      >
        <p className="mb-1 text-sm text-[#A3A3A3]">{title}</p>
        <p className="text-sm text-red-400">{error}</p>
      </div>
    );
  }

  const hasChange = change !== undefined;
  const trendColor =
    !hasChange || change === 0
      ? "text-[#A3A3A3]"
      : change > 0
        ? "text-green-400"
        : "text-red-400";

  return (
    <article
      aria-label={title}
      className="rounded-xl border border-[#1F1F1F] bg-[#111111] p-5 transition-colors hover:border-[#2E2E2E]"
    >
      <p className="mb-1 text-sm text-[#A3A3A3]">{title}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      {hasChange && (
        <div className={`mt-2 flex items-center gap-1 text-xs ${trendColor}`}>
          <TrendIcon change={change} />
          <span>
            {change > 0 ? "+" : ""}
            {change}%{changeLabel ? ` ${changeLabel}` : ""}
          </span>
        </div>
      )}
    </article>
  );
}

export interface DashboardStatCardsProps {
  cards: StatCardData[];
}

export default function DashboardStatCards({ cards }: DashboardStatCardsProps) {
  if (!cards || cards.length === 0) {
    return (
      <p className="text-sm text-[#6F6F6F]" role="status">
        No stats available.
      </p>
    );
  }

  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="Dashboard statistics"
    >
      {cards.map((card, index) => (
        <StatCard key={`${card.title}-${index}`} {...card} />
      ))}
    </div>
  );
}
