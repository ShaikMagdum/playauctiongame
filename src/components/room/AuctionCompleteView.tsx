"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Home,
  MessageSquare,
  Send,
  Share2,
  Trophy,
  Users,
} from "lucide-react";
import { SquadViewer } from "@/components/room/SquadViewer";
import { TeamBadge } from "@/components/TeamBadge";
import { formatPriceLakhs, IPL_TEAMS, IPL_TEAM_MAP } from "@/lib/constants";
import { AuctionRoomState, TeamId } from "@/types/auction";

interface AuctionCompleteViewProps {
  room: AuctionRoomState;
  participantId: string;
  onSendChat: (msg: string) => void;
}

export function AuctionCompleteView({
  room,
  participantId,
  onSendChat,
}: AuctionCompleteViewProps) {
  const [tab, setTab] = useState<"squads" | "leaderboard" | "chat">("squads");
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState("");

  const me = room.participants.find((p) => p.participantId === participantId);
  const myTeamId = me?.teamId ?? null;

  const sortedTeams = [...IPL_TEAMS].sort((a, b) => {
    if (a.id === myTeamId) return -1;
    if (b.id === myTeamId) return 1;
    return (
      room.teams[b.id].squad.length - room.teams[a.id].squad.length
    );
  });

  const expensiveBuys = [...room.soldPlayers].sort(
    (a, b) => b.soldPriceLakhs - a.soldPriceLakhs
  );

  const handleShareResults = async () => {
    const topLines = expensiveBuys
      .slice(0, 5)
      .map(
        (p, i) =>
          `${i + 1}. ${p.name} -> ${IPL_TEAM_MAP[p.soldTo].shortName} (${formatPriceLakhs(p.soldPriceLakhs)})`
      )
      .join("\n");
    const summary = `IPL Auction Complete (Room ${room.code})!\nTop Buys:\n${
      topLines || "No auction buys recorded."
    }`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText("");
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl text-white">
            Auction Complete!
          </h1>
          <p className="text-xs font-mono text-neutral-400 mt-0.5">
            Room: <span className="text-amber-400 font-bold">{room.code}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareResults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-white transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied Summary</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </>
            )}
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setTab("squads")}
          className={`py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            tab === "squads"
              ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
              : "border-neutral-800 bg-neutral-900/70 text-neutral-400 hover:text-white"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Squads</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("leaderboard")}
          className={`py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            tab === "leaderboard"
              ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
              : "border-neutral-800 bg-neutral-900/70 text-neutral-400 hover:text-white"
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Leaderboard</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            tab === "chat"
              ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
              : "border-neutral-800 bg-neutral-900/70 text-neutral-400 hover:text-white"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Chat</span>
        </button>
      </div>

      {tab === "squads" && (
        <div className="space-y-4">
          {sortedTeams.map((t) => (
            <SquadViewer
              key={t.id}
              team={room.teams[t.id]}
              isYou={t.id === myTeamId}
            />
          ))}
        </div>
      )}

      {tab === "leaderboard" && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-5 space-y-5">
          <div>
            <h2 className="font-display font-bold text-base text-amber-400 mb-3 flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>Most Expensive Auction Buys</span>
            </h2>
            {expensiveBuys.length === 0 ? (
              <p className="text-xs text-neutral-500">
                No auction buys were made before ending.
              </p>
            ) : (
              <div className="space-y-2">
                {expensiveBuys.slice(0, 20).map((p, idx) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-neutral-800 bg-neutral-950/60 px-3.5 py-2.5 flex items-center justify-between gap-3"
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
                          {p.wonByCap ? " • Auto-Won at Cap" : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <TeamBadge
                        teamId={p.soldTo}
                        size="sm"
                        shape="rounded"
                      />
                      <span className="font-mono font-bold text-sm text-emerald-400">
                        {formatPriceLakhs(p.soldPriceLakhs)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display font-bold text-base text-white mb-3">
              Franchise Summary
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {IPL_TEAMS.map((t) => {
                const state = room.teams[t.id as TeamId];
                const spent = state.squad.reduce(
                  (s, p) => s + p.soldPriceLakhs,
                  0
                );
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <TeamBadge teamId={t.id} size="sm" shape="rounded" />
                      <div>
                        <div className="text-xs font-bold text-white">
                          {t.city}
                        </div>
                        <div className="text-[11px] text-neutral-400">
                          {state.squad.length} players
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-xs text-amber-400">
                        {formatPriceLakhs(spent)} spent
                      </div>
                      <div className="font-mono text-[10px] text-emerald-400">
                        {formatPriceLakhs(state.remainingPurseLakhs)} left
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "chat" && (
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 space-y-3">
          <div className="h-64 overflow-y-auto space-y-2 pr-1">
            {room.activity.map((act) => (
              <div key={act.id} className="text-xs text-neutral-300">
                {act.type === "chat" ? (
                  <>
                    <span className="font-semibold text-amber-300 mr-1.5">
                      {act.actorName}:
                    </span>
                    <span>{act.message}</span>
                  </>
                ) : (
                  <span className="text-neutral-400">{act.message}</span>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={submitChat} className="flex items-center gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Send a message..."
              className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-xs text-white placeholder:text-neutral-500"
            />
            <button
              type="submit"
              className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
