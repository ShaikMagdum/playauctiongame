"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Gavel,
  MessageSquare,
  Play,
  Send,
  Settings,
  Share2,
  Users,
  Wifi,
} from "lucide-react";
import {
  CategoryLimitsEditor,
  hasAnyCategoryLimit,
} from "@/components/CategoryLimitsEditor";
import { TeamBadge } from "@/components/TeamBadge";
import {
  AUCTION_MODE_MAP,
  BID_TIMER_OPTIONS,
  formatPriceLakhs,
  IPL_TEAMS,
  IPL_TEAM_MAP,
} from "@/lib/constants";
import {
  AuctionRoomState,
  CategoryBidLimits,
  TeamId,
} from "@/types/auction";

interface RoomLobbyProps {
  room: AuctionRoomState;
  participantId: string;
  onSelectTeam: (teamId: TeamId) => void;
  onStartAuction: () => void;
  onUpdateSettings: (patch: {
    bidTimerSeconds?: number;
    startingPurseLakhs?: number;
    categoryBidLimits?: CategoryBidLimits;
  }) => void;
  onSendChat: (msg: string) => void;
}

const PURSE_OPTIONS_CR = [90, 100, 120, 125, 150];

export function RoomLobby({
  room,
  participantId,
  onSelectTeam,
  onStartAuction,
  onUpdateSettings,
  onSendChat,
}: RoomLobbyProps) {
  const [activeTab, setActiveTab] = useState<"players" | "chat" | "settings">(
    "chat"
  );
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState("");
  const [confirmStartOpen, setConfirmStartOpen] = useState(false);
  const [limitsEnabled, setLimitsEnabled] = useState<boolean>(() =>
    hasAnyCategoryLimit(room.categoryBidLimits)
  );

  const me = room.participants.find((p) => p.participantId === participantId);
  const isHost = room.hostId === participantId;
  const takenTeamsCount = IPL_TEAMS.filter(
    (t) => room.teams[t.id].ownerId !== null
  ).length;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${room.code}`
      : `/room/${room.code}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Join IPL Auction Room ${room.code}`,
          text: `Join my IPL Auction room (${room.code})!`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopy();
  };

  const handleStartClick = () => {
    if (takenTeamsCount < 10) {
      setConfirmStartOpen(true);
    } else {
      onStartAuction();
    }
  };

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText("");
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-4 space-y-4">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-neutral-400">Room:</span>
          <span className="font-mono font-bold text-amber-400 tracking-wider">
            {room.code}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {isHost ? (
            <button
              type="button"
              onClick={handleStartClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-black font-display font-bold text-xs shadow-md shadow-orange-500/20 cursor-pointer transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start</span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px] text-neutral-400">
              Waiting for host
            </span>
          )}
          <span
            className="text-emerald-400"
            title="Live server connection active"
          >
            <Wifi className="w-4 h-4" />
          </span>
        </div>
      </header>

      {/* Invite Friends */}
      <section className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Share2 className="w-3.5 h-3.5 text-amber-400" />
          <span>Invite Friends</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800 px-3.5 py-2.5 text-xs font-mono text-neutral-300 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="w-10 h-10 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 flex items-center justify-center transition-colors shrink-0"
            title="Copy room link"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs transition-colors shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
        </div>
      </section>

      {/* Select Your Team */}
      <section className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Users className="w-3.5 h-3.5 text-amber-400" />
            <span>Select Your Team</span>
          </div>
          {me?.teamId && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200">
              <TeamBadge teamId={me.teamId} size="xs" />
              <span>{IPL_TEAM_MAP[me.teamId].city}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {IPL_TEAMS.map((team) => {
            const state = room.teams[team.id];
            const isMine = state.ownerId === participantId;
            const isTakenByOther =
              state.ownerId !== null && state.ownerId !== participantId;

            return (
              <button
                key={team.id}
                type="button"
                disabled={isTakenByOther}
                onClick={() => onSelectTeam(team.id)}
                className={`rounded-xl border p-3 flex flex-col items-center justify-center gap-1.5 transition-all ${
                  isMine
                    ? "border-amber-500 bg-amber-500/10 shadow-md shadow-amber-500/10"
                    : isTakenByOther
                    ? "border-neutral-800/60 bg-neutral-950/40 opacity-50 cursor-not-allowed"
                    : "border-neutral-800 bg-neutral-950/60 hover:border-neutral-600 cursor-pointer"
                }`}
              >
                <TeamBadge teamId={team.id} size="md" />
                <span className="text-[11px] font-medium text-neutral-300 truncate max-w-full">
                  {state.ownerName ?? team.city}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Panel: Players / Chat / Settings */}
      <section className="rounded-2xl border border-neutral-800 bg-neutral-900/70 overflow-hidden">
        <div className="grid grid-cols-3 border-b border-neutral-800 bg-neutral-950/40 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("players")}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === "players"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Players</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] font-mono">
              {takenTeamsCount}/10
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === "chat"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === "settings"
                ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>

        <div className="p-4">
          {activeTab === "players" && (
            <div className="space-y-2">
              {room.participants.map((p) => (
                <div
                  key={p.participantId}
                  className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    {p.teamId ? (
                      <TeamBadge teamId={p.teamId} size="sm" />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-neutral-800 text-[10px] flex items-center justify-center text-neutral-400">
                        ?
                      </span>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">
                          {p.name}
                        </span>
                        {p.isHost && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                            Host
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-neutral-400">
                        {p.teamId
                          ? IPL_TEAM_MAP[p.teamId].name
                          : "No team selected"}
                      </span>
                    </div>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
              ))}
            </div>
          )}

          {activeTab === "chat" && (
            <div className="space-y-3">
              <div className="h-44 overflow-y-auto space-y-2 pr-1">
                {room.activity.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-2 text-xs text-neutral-300"
                  >
                    {act.teamId && (
                      <TeamBadge
                        teamId={act.teamId}
                        size="xs"
                        shape="rounded"
                        className="mt-0.5"
                      />
                    )}
                    <div>
                      {act.type === "chat" ? (
                        <>
                          <span className="font-semibold text-amber-300 mr-1.5">
                            {act.actorName}:
                          </span>
                          <span>{act.message}</span>
                        </>
                      ) : (
                        <span
                          className={
                            act.type === "join"
                              ? "text-emerald-400"
                              : "text-neutral-300"
                          }
                        >
                          {act.message}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={submitChat} className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Say something..."
                  className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-xs text-white placeholder:text-neutral-500"
                />
                <button
                  type="submit"
                  className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center transition-colors shrink-0"
                  aria-label="Send chat message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-4">
              {/* Bid Timer */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Clock className="w-4 h-4 text-purple-400" />
                    <span>Bid Timer</span>
                  </div>
                  <span className="font-mono font-bold text-xs text-purple-400">
                    {room.bidTimerSeconds}s
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Time allowed for each player auction
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {BID_TIMER_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={!isHost}
                      onClick={() =>
                        onUpdateSettings({ bidTimerSeconds: sec })
                      }
                      className={`py-2 rounded-lg text-xs font-mono font-semibold transition-colors ${
                        room.bidTimerSeconds === sec
                          ? "bg-purple-500 text-white"
                          : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700 disabled:opacity-60"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Bid Limits (Host editable in lobby) */}
              <CategoryLimitsEditor
                limits={room.categoryBidLimits}
                enabled={
                  isHost
                    ? limitsEnabled || hasAnyCategoryLimit(room.categoryBidLimits)
                    : hasAnyCategoryLimit(room.categoryBidLimits)
                }
                onToggleEnabled={(nextEnabled) => {
                  setLimitsEnabled(nextEnabled);
                  if (!nextEnabled) {
                    onUpdateSettings({
                      categoryBidLimits: {
                        Batsman: null,
                        Bowler: null,
                        "All-Rounder": null,
                        "Wicket-Keeper": null,
                      },
                    });
                  }
                }}
                disabled={!isHost}
                onChange={(nextLimits) =>
                  onUpdateSettings({ categoryBidLimits: nextLimits })
                }
              />

              {/* Auction Mode */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 px-3.5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Gavel className="w-4 h-4 text-amber-400" />
                  <span>Auction Mode</span>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 text-xs font-semibold">
                  {AUCTION_MODE_MAP[room.mode]?.shortTitle}
                </span>
              </div>

              {/* Starting Purse */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    ₹ Starting Purse
                  </span>
                  <span className="font-mono font-bold text-xs text-emerald-400">
                    ₹{formatPriceLakhs(room.startingPurseLakhs)}
                  </span>
                </div>
                {isHost && (
                  <div className="grid grid-cols-5 gap-1.5">
                    {PURSE_OPTIONS_CR.map((cr) => {
                      const active = room.startingPurseLakhs === cr * 100;
                      return (
                        <button
                          key={cr}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ startingPurseLakhs: cr * 100 })
                          }
                          className={`py-1.5 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
                            active
                              ? "bg-emerald-500 text-black"
                              : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                          }`}
                        >
                          {cr} Cr
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Start Confirmation Modal */}
      {confirmStartOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900 p-5 space-y-4 shadow-2xl">
            <h3 className="font-display font-bold text-lg text-white">
              Only {takenTeamsCount} of 10 teams joined
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              You can start the auction right now or wait for more friends to join your room.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmStartOpen(false)}
                className="py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 transition-colors"
              >
                Wait for Others
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmStartOpen(false);
                  onStartAuction();
                }}
                className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-display font-bold text-black transition-colors"
              >
                Start Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
