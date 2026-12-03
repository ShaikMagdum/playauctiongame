"use client";

import React from "react";
import { Globe } from "lucide-react";
import { TeamBadge } from "@/components/TeamBadge";
import {
  CATEGORY_PLURAL_LABELS,
  formatPriceLakhs,
  IPL_TEAM_MAP,
} from "@/lib/constants";
import { PlayerCategory, TeamState } from "@/types/auction";

const DISPLAY_ORDER: PlayerCategory[] = [
  "Wicket-Keeper",
  "Batsman",
  "All-Rounder",
  "Bowler",
];

interface SquadViewerProps {
  team: TeamState;
  isYou?: boolean;
}

export function SquadViewer({ team, isYou = false }: SquadViewerProps) {
  const info = IPL_TEAM_MAP[team.teamId];
  const overseasCount = team.squad.filter((p) => p.nationality === "OS").length;
  const totalSpent = team.squad.reduce((sum, p) => sum + p.soldPriceLakhs, 0);

  return (
    <div className="rounded-2xl border border-amber-500/35 bg-neutral-900/70 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TeamBadge teamId={team.teamId} size="md" shape="rounded" />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-base text-white">
                {info.name}
              </h3>
              {isYou && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold uppercase">
                  YOU
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400">
              {team.ownerName ?? "CPU / Unclaimed"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5 text-right">
          <div>
            <div className="font-mono font-bold text-sm text-blue-400">
              {team.squad.length}
            </div>
            <div className="text-[10px] text-neutral-500">Players</div>
          </div>
          <div>
            <div className="font-mono font-bold text-sm text-purple-400">
              {overseasCount}
            </div>
            <div className="text-[10px] text-neutral-500">Overseas</div>
          </div>
          <div>
            <div className="font-mono font-bold text-sm text-emerald-400">
              {formatPriceLakhs(team.remainingPurseLakhs)}
            </div>
            <div className="text-[10px] text-neutral-500">Remaining</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-neutral-950/70 border border-neutral-800 px-3.5 py-2.5 text-xs">
        <span className="text-neutral-400">Total Spent</span>
        <span className="font-mono font-bold text-amber-400">
          {formatPriceLakhs(totalSpent)}
        </span>
      </div>

      {team.squad.length === 0 ? (
        <p className="text-xs text-neutral-500 text-center py-4">
          No players acquired yet.
        </p>
      ) : (
        <div className="space-y-4">
          {DISPLAY_ORDER.map((role) => {
            const players = team.squad.filter((p) => p.role === role);
            if (players.length === 0) return null;
            return (
              <div key={role}>
                <div className="text-[10px] font-mono font-bold tracking-wider text-neutral-500 mb-2">
                  {CATEGORY_PLURAL_LABELS[role]} ({players.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950/60 px-3 py-2"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-medium text-neutral-100 truncate">
                          {p.name}
                        </span>
                        {p.nationality === "OS" && (
                          <Globe className="w-3 h-3 text-purple-400 shrink-0" />
                        )}
                        {p.wonByCap && (
                          <span className="px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-mono shrink-0">
                            CAP
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono text-xs font-bold shrink-0 ${
                          p.isRetained ? "text-amber-400" : "text-emerald-400"
                        }`}
                      >
                        {formatPriceLakhs(p.soldPriceLakhs)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
