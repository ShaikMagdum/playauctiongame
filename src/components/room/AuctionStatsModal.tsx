"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Globe,
  Trophy,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { TeamBadge } from "@/components/TeamBadge";
import { formatPriceLakhs, IPL_TEAMS, IPL_TEAM_MAP } from "@/lib/constants";
import {
  AuctionPlayer,
  AuctionRoomState,
  PlayerCategory,
  TeamId,
} from "@/types/auction";

interface AuctionStatsModalProps {
  room: AuctionRoomState;
  onClose: () => void;
}

const ROLE_BADGE: Record<PlayerCategory, string> = {
  Batsman: "bg-blue-500/20 text-blue-400",
  Bowler: "bg-emerald-500/20 text-emerald-400",
  "All-Rounder": "bg-purple-500/20 text-purple-400",
  "Wicket-Keeper": "bg-amber-500/20 text-amber-400",
};

export function AuctionStatsModal({ room, onClose }: AuctionStatsModalProps) {
  const [tab, setTab] = useState<
    "upcoming" | "sold" | "unsold" | "leaderboard"
  >("upcoming");

  // Group upcoming players by setCode preserving order
  const groupedSets: { setCode: string; players: AuctionPlayer[] }[] = [];
  const setMap = new Map<string, AuctionPlayer[]>();
  for (const p of room.upcomingQueue) {
    let arr = setMap.get(p.setCode);
    if (!arr) {
      arr = [];
      setMap.set(p.setCode, arr);
      groupedSets.push({ setCode: p.setCode, players: arr });
    }
    arr.push(p);
  }

  const expensiveBuys = [...room.soldPlayers].sort(
    (a, b) => b.soldPriceLakhs - a.soldPriceLakhs
  );

  const teamSpending = IPL_TEAMS.map((t) => {
    const state = room.teams[t.id];
    const auctionBuys = state.squad.filter((p) => !p.isRetained);
    const spent = auctionBuys.reduce((s, p) => s + p.soldPriceLakhs, 0);
    return {
      teamId: t.id as TeamId,
      city: t.city,
      playersCount: auctionBuys.length,
      spentLakhs: spent,
    };
  })
    .filter((item) => item.playersCount > 0)
    .sort((a, b) => b.spentLakhs - a.spentLakhs);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800">
          <h2 className="font-display font-bold text-lg text-white">
            Auction Stats
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-5 pt-3 pb-2 border-b border-neutral-800">
          <button
            type="button"
            onClick={() => setTab("upcoming")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === "upcoming"
                ? "bg-neutral-800 text-white"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Upcoming</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-700 text-[10px] font-mono">
              {room.upcomingQueue.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("sold")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === "sold"
                ? "bg-neutral-800 text-white"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Sold</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-700 text-[10px] font-mono">
              {room.soldPlayers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("unsold")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === "unsold"
                ? "bg-neutral-800 text-white"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Unsold</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-700 text-[10px] font-mono">
              {room.unsoldPlayers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("leaderboard")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === "leaderboard"
                ? "bg-neutral-800 text-white"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Leaderboard</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-700 text-[10px] font-mono">
              {room.soldPlayers.length}
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === "upcoming" && (
            <>
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 px-3.5 py-2.5 text-xs text-purple-200">
                Upcoming player will be chosen randomly from each set during the auction.
              </div>

              {groupedSets.length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-8">
                  No upcoming players remaining.
                </p>
              ) : (
                groupedSets.map((grp) => (
                  <div key={grp.setCode} className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 font-mono font-bold text-xs">
                        {grp.setCode}
                      </span>
                      <div className="h-px flex-1 bg-neutral-800" />
                      <span className="text-xs text-neutral-500 font-mono">
                        {grp.players.length} players
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {grp.players.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {p.name}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${ROLE_BADGE[p.role]}`}
                              >
                                {p.role}
                              </span>
                              {p.nationality === "OS" && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-medium">
                                  <Globe className="w-2.5 h-2.5" />
                                  OS
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono font-bold text-xs text-emerald-400">
                              {formatPriceLakhs(p.basePriceLakhs)}
                            </div>
                            <div className="text-[10px] text-neutral-500">
                              Base
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {tab === "sold" && (
            <div className="space-y-2.5">
              {room.soldPlayers.length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-8">
                  No players sold yet.
                </p>
              ) : (
                room.soldPlayers
                  .slice()
                  .reverse()
                  .map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <TeamBadge teamId={p.soldTo} size="sm" shape="rounded" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {p.name}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${ROLE_BADGE[p.role]}`}
                            >
                              {p.role}
                            </span>
                            <span className="text-[11px] text-neutral-400">
                              {IPL_TEAM_MAP[p.soldTo].city}
                            </span>
                            {p.wonByCap && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                                CAP WIN
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-sm text-emerald-400 shrink-0">
                        {formatPriceLakhs(p.soldPriceLakhs)}
                      </span>
                    </div>
                  ))
              )}
            </div>
          )}

          {tab === "unsold" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {room.unsoldPlayers.length === 0 ? (
                <p className="col-span-full text-xs text-neutral-500 text-center py-8">
                  No unsold players yet.
                </p>
              ) : (
                room.unsoldPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-semibold text-neutral-200">
                        {p.name}
                      </div>
                      <span
                        className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${ROLE_BADGE[p.role]}`}
                      >
                        {p.role}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-neutral-400">
                      {formatPriceLakhs(p.basePriceLakhs)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "leaderboard" && (
            <div className="space-y-6">
              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-3">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Most Expensive Buys</span>
                </h3>
                {expensiveBuys.length === 0 ? (
                  <p className="text-xs text-neutral-500">No buys yet.</p>
                ) : (
                  <div className="space-y-2">
                    {expensiveBuys.slice(0, 15).map((p, idx) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-mono text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-neutral-400">
                              {p.role}
                              {p.wonByCap ? " • Won at Cap" : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <TeamBadge
                            teamId={p.soldTo}
                            size="sm"
                            shape="rounded"
                          />
                          <span className="font-mono font-bold text-sm text-amber-400">
                            {formatPriceLakhs(p.soldPriceLakhs)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-3">
                  <Users className="w-3.5 h-3.5" />
                  <span>Team Spending</span>
                </h3>
                {teamSpending.length === 0 ? (
                  <p className="text-xs text-neutral-500">
                    No auction spending recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {teamSpending.map((item) => (
                      <div
                        key={item.teamId}
                        className="rounded-xl border border-neutral-800 bg-neutral-950/60 px-3.5 py-2.5 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <TeamBadge
                            teamId={item.teamId}
                            size="sm"
                            shape="rounded"
                          />
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {item.city}
                            </div>
                            <div className="text-[11px] text-neutral-400">
                              {item.playersCount}{" "}
                              {item.playersCount === 1 ? "player" : "players"}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-sm text-emerald-400">
                            {formatPriceLakhs(item.spentLakhs)}
                          </div>
                          <div className="text-[10px] text-neutral-500">
                            spent
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
