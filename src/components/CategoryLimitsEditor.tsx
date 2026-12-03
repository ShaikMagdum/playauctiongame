"use client";

import React from "react";
import { ShieldAlert, RotateCcw } from "lucide-react";
import {
  CATEGORY_LABELS,
  DEFAULT_CATEGORY_BID_LIMITS,
  PLAYER_CATEGORIES,
} from "@/lib/constants";
import { CategoryBidLimits, PlayerCategory } from "@/types/auction";

interface CategoryLimitsEditorProps {
  limits: CategoryBidLimits;
  onChange: (next: CategoryBidLimits) => void;
  disabled?: boolean;
  compact?: boolean;
}

const ROLE_ACCENTS: Record<PlayerCategory, string> = {
  Batsman: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Bowler: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  "All-Rounder": "bg-purple-500/15 text-purple-400 border-purple-500/30",
  "Wicket-Keeper": "bg-amber-500/15 text-amber-400 border-amber-500/30",
};

export function CategoryLimitsEditor({
  limits,
  onChange,
  disabled = false,
  compact = false,
}: CategoryLimitsEditorProps) {
  const handleCrChange = (role: PlayerCategory, rawCr: string) => {
    const parsed = parseFloat(rawCr);
    if (Number.isNaN(parsed)) return;
    const clampedLakhs = Math.max(30, Math.min(12000, Math.round(parsed * 100)));
    onChange({
      ...limits,
      [role]: clampedLakhs,
    });
  };

  const adjustCr = (role: PlayerCategory, deltaCr: number) => {
    const currentLakhs = limits[role];
    const nextLakhs = Math.max(
      50,
      Math.min(12000, currentLakhs + Math.round(deltaCr * 100))
    );
    onChange({
      ...limits,
      [role]: nextLakhs,
    });
  };

  return (
    <div
      className={`rounded-xl border border-amber-500/25 bg-neutral-950/60 ${
        compact ? "p-3" : "p-3.5 md:p-4"
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 uppercase tracking-wider font-display">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Category Bid Limits</span>
          </div>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Bids stop at the cap and the highest bidder wins automatically.
          </p>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_CATEGORY_BID_LIMITS })}
            className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-amber-400 transition-colors shrink-0 px-2 py-1 rounded-md bg-neutral-900 border border-neutral-800"
            title="Reset to default limits (20/10/20/15 Cr)"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {PLAYER_CATEGORIES.map((role) => {
          const crValue = Number((limits[role] / 100).toFixed(2));
          return (
            <div
              key={role}
              className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-900/80 px-2.5 py-2"
            >
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${ROLE_ACCENTS[role]}`}
              >
                {CATEGORY_LABELS[role]}
              </span>

              <div className="flex items-center gap-1">
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => adjustCr(role, -1)}
                    className="w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-mono flex items-center justify-center transition-colors"
                    aria-label={`Decrease ${CATEGORY_LABELS[role]} limit`}
                  >
                    -
                  </button>
                )}
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min={0.5}
                    max={120}
                    step={0.5}
                    disabled={disabled}
                    value={crValue}
                    onChange={(e) => handleCrChange(role, e.target.value)}
                    aria-label={`${CATEGORY_LABELS[role]} bid limit in Cr`}
                    className="w-16 rounded bg-neutral-950 border border-neutral-700 focus:border-amber-500 focus:outline-none px-1.5 py-1 text-right text-xs font-mono font-semibold text-white disabled:opacity-60"
                  />
                  <span className="ml-1 text-[11px] font-mono text-neutral-400">
                    Cr
                  </span>
                </div>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => adjustCr(role, 1)}
                    className="w-6 h-6 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-mono flex items-center justify-center transition-colors"
                    aria-label={`Increase ${CATEGORY_LABELS[role]} limit`}
                  >
                    +
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
