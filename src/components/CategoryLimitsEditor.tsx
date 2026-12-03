"use client";

import React from "react";
import { ShieldAlert, ShieldOff, Eraser } from "lucide-react";
import {
  CATEGORY_LABELS,
  EMPTY_CATEGORY_BID_LIMITS,
  formatPriceLakhs,
  PLAYER_CATEGORIES,
} from "@/lib/constants";
import { CategoryBidLimits, PlayerCategory } from "@/types/auction";

interface CategoryLimitsEditorProps {
  limits: CategoryBidLimits;
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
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

export function hasAnyCategoryLimit(limits: CategoryBidLimits): boolean {
  return PLAYER_CATEGORIES.some((role) => limits[role] !== null);
}

export function CategoryLimitsEditor({
  limits,
  enabled,
  onToggleEnabled,
  onChange,
  disabled = false,
  compact = false,
}: CategoryLimitsEditorProps) {
  const handleCrChange = (role: PlayerCategory, rawCr: string) => {
    const trimmed = rawCr.trim();
    if (!trimmed) {
      onChange({ ...limits, [role]: null });
      return;
    }
    const parsed = parseFloat(trimmed);
    if (Number.isNaN(parsed) || parsed <= 0) {
      onChange({ ...limits, [role]: null });
      return;
    }
    const clampedLakhs = Math.max(30, Math.min(12000, Math.round(parsed * 100)));
    onChange({
      ...limits,
      [role]: clampedLakhs,
    });
  };

  return (
    <div
      className={`rounded-xl border border-neutral-800 bg-neutral-950/60 ${
        compact ? "p-3" : "p-3.5 md:p-4"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-200 uppercase tracking-wider font-display">
          {enabled ? (
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <ShieldOff className="w-3.5 h-3.5 text-neutral-400" />
          )}
          <span>Category Bid Limits</span>
        </div>

        {!disabled && (
          <div className="inline-flex rounded-lg bg-neutral-900 border border-neutral-800 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onToggleEnabled(false);
                onChange({ ...EMPTY_CATEGORY_BID_LIMITS });
              }}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                !enabled
                  ? "bg-neutral-700 text-white"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              Not Required
            </button>
            <button
              type="button"
              onClick={() => onToggleEnabled(true)}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                enabled
                  ? "bg-amber-500 text-black"
                  : "text-neutral-400 hover:text-neutral-200"
              }`}
            >
              Set Limits
            </button>
          </div>
        )}
      </div>

      {!enabled ? (
        <p className="text-[11px] text-neutral-400">
          No category limits applied. Teams can bid freely up to their remaining purse.
        </p>
      ) : disabled ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PLAYER_CATEGORIES.map((role) => (
            <div
              key={role}
              className="rounded-lg border border-neutral-800 bg-neutral-900/80 px-2.5 py-2"
            >
              <div className="text-[10px] text-neutral-400">
                {CATEGORY_LABELS[role]}
              </div>
              <div className="font-mono font-bold text-xs text-amber-300 mt-0.5">
                {limits[role] !== null
                  ? formatPriceLakhs(limits[role] as number)
                  : "No limit"}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-neutral-400">
              Enter limits manually in Cr (leave blank for unlimited). Highest bidder wins automatically when a cap is reached.
            </p>
            <button
              type="button"
              onClick={() => onChange({ ...EMPTY_CATEGORY_BID_LIMITS })}
              className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-amber-400 transition-colors shrink-0 px-2 py-1 rounded-md bg-neutral-900 border border-neutral-800"
              title="Clear all category limits"
            >
              <Eraser className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PLAYER_CATEGORIES.map((role) => {
              const val = limits[role];
              const crDisplay =
                val !== null ? String(Number((val / 100).toFixed(2))) : "";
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

                  <div className="flex items-center">
                    <input
                      type="number"
                      min={0.3}
                      max={120}
                      step={0.5}
                      value={crDisplay}
                      onChange={(e) => handleCrChange(role, e.target.value)}
                      placeholder="No limit"
                      aria-label={`${CATEGORY_LABELS[role]} bid limit in Cr`}
                      className="w-20 rounded bg-neutral-950 border border-neutral-700 focus:border-amber-500 focus:outline-none px-2 py-1 text-right text-xs font-mono font-semibold text-white placeholder:text-neutral-500 placeholder:font-sans placeholder:font-normal"
                    />
                    <span className="ml-1.5 text-[11px] font-mono text-neutral-400">
                      Cr
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
