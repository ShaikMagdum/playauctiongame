"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Briefcase,
  Check,
  Copy,
  Gavel,
  Globe,
  Home,
  ListOrdered,
  MessageSquare,
  Pause,
  Play,
  Send,
  Settings,
  ShieldAlert,
  Square,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import { AuctionStatsModal } from "@/components/room/AuctionStatsModal";
import { SquadViewer } from "@/components/room/SquadViewer";
import { TeamBadge } from "@/components/TeamBadge";
import {
  AUCTION_MODE_MAP,
  BID_TIMER_OPTIONS,
  CATEGORY_LABELS,
  computeNextBid,
  formatPriceLakhs,
  IPL_TEAMS,
  IPL_TEAM_MAP,
  PLAYER_CATEGORIES,
} from "@/lib/constants";
import { AuctionRoomState, PlayerCategory, TeamId } from "@/types/auction";

interface LiveAuctionViewProps {
  room: AuctionRoomState;
  participantId: string;
  onBid: () => void;
  onPauseToggle: () => void;
  onEndAuction: () => void;
  onUpdateSettings: (patch: { bidTimerSeconds: number }) => void;
  onSendChat: (msg: string) => void;
  bidError: string | null;
}

const ROLE_BADGE_STYLE: Record<PlayerCategory, string> = {
  Batsman: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Bowler: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "All-Rounder": "bg-purple-500/20 text-purple-400 border-purple-500/30",
  "Wicket-Keeper": "bg-amber-500/20 text-amber-400 border-amber-500/30",
};

function playTone(freq: number, duration = 0.09, type: OscillatorType = "sine") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Audio blocked or unsupported
  }
}

export function LiveAuctionView({
  room,
  participantId,
  onBid,
  onPauseToggle,
  onEndAuction,
  onUpdateSettings,
  onSendChat,
  bidError,
}: LiveAuctionViewProps) {
  const [bottomTab, setBottomTab] = useState<"activity" | "squad" | "settings">(
    "activity"
  );
  const [selectedSquadTeam, setSelectedSquadTeam] = useState<TeamId>("MI");
  const [statsOpen, setStatsOpen] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState("");
  const lastSoldTsRef = useRef<number>(0);
  const lastBidCountRef = useRef<number>(0);
  const activityEndRef = useRef<HTMLDivElement | null>(null);

  const me = room.participants.find((p) => p.participantId === participantId);
  const myTeamId = me?.teamId ?? null;
  const myTeam = myTeamId ? room.teams[myTeamId] : null;
  const isHost = room.hostId === participantId;

  useEffect(() => {
    if (myTeamId) {
      setSelectedSquadTeam(myTeamId);
    }
  }, [myTeamId]);

  // Trigger sound & confetti when a new player is SOLD
  useEffect(() => {
    if (
      room.lastSoldBanner &&
      room.lastSoldBanner.timestamp !== lastSoldTsRef.current
    ) {
      lastSoldTsRef.current = room.lastSoldBanner.timestamp;
      if (!muted) {
        playTone(660, 0.12, "triangle");
        setTimeout(() => playTone(880, 0.18, "triangle"), 90);
      }
      try {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore
      }
    }
  }, [room.lastSoldBanner, muted]);

  // Sound on new bid
  useEffect(() => {
    const count = room.currentBid?.bidCount ?? 0;
    if (count > 0 && count !== lastBidCountRef.current) {
      lastBidCountRef.current = count;
      if (!muted) {
        playTone(520, 0.06, "sine");
      }
    }
  }, [room.currentBid?.bidCount, muted]);

  const handleCopyInvite = async () => {
    try {
      const url = `${window.location.origin}/room/${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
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

  const bid = room.currentBid;
  const isPaused = room.status === "paused";
  const timerPct =
    bid && room.bidTimerSeconds > 0
      ? Math.max(0, Math.min(100, (bid.secondsRemaining / room.bidTimerSeconds) * 100))
      : 0;

  const nextBidCalc = bid
    ? computeNextBid({
        currentBidLakhs: bid.currentBidLakhs,
        hasHighestBidder: bid.highestBidderTeam !== null,
        basePriceLakhs: bid.player.basePriceLakhs,
        categoryLimitLakhs: bid.categoryLimitLakhs,
      })
    : null;

  const isHighestBidder =
    Boolean(bid?.highestBidderTeam) && bid?.highestBidderTeam === myTeamId;
  const hasEnoughPurse =
    Boolean(myTeam && nextBidCalc) &&
    (myTeam?.remainingPurseLakhs ?? 0) >= (nextBidCalc?.nextBidLakhs ?? 0);

  const canPlaceBid =
    room.status === "live" &&
    Boolean(bid) &&
    Boolean(myTeam) &&
    Boolean(nextBidCalc?.canBid) &&
    !bid?.capReached &&
    !isHighestBidder &&
    hasEnoughPurse;

  let bidButtonText = "Select a team to bid";
  if (!bid) {
    bidButtonText = "Preparing next player...";
  } else if (isPaused) {
    bidButtonText = "Auction Paused";
  } else if (
    bid.categoryLimitLakhs !== null &&
    (bid.capReached ||
      (bid.highestBidderTeam && bid.currentBidLakhs >= bid.categoryLimitLakhs))
  ) {
    bidButtonText = `CAP REACHED (${formatPriceLakhs(bid.categoryLimitLakhs)})`;
  } else if (!myTeam) {
    bidButtonText = "Spectating (No Team)";
  } else if (isHighestBidder) {
    bidButtonText = `Highest Bidder (${myTeam.teamId})`;
  } else if (!hasEnoughPurse && nextBidCalc) {
    bidButtonText = `Insufficient Purse (Need ${formatPriceLakhs(nextBidCalc.nextBidLakhs)})`;
  } else if (nextBidCalc) {
    if (!bid.highestBidderTeam) {
      bidButtonText = nextBidCalc.willReachCap
        ? `BID ${formatPriceLakhs(nextBidCalc.nextBidLakhs)} • AUTO-WIN CAP`
        : `BID ${formatPriceLakhs(nextBidCalc.nextBidLakhs)}`;
    } else {
      bidButtonText = nextBidCalc.willReachCap
        ? `BID (+${formatPriceLakhs(nextBidCalc.incrementLakhs)}) • HITS CAP!`
        : `BID (+${formatPriceLakhs(nextBidCalc.incrementLakhs)})`;
    }
  }

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-4 space-y-3.5">
      {/* Top Action Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-neutral-400">Room:</span>
            <span className="font-mono font-bold text-amber-400 tracking-wider">
              {room.code}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-[11px] font-mono text-neutral-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            {room.participants.length}/{IPL_TEAMS.filter((t) => room.teams[t.id].ownerId).length}
          </span>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 flex items-center justify-center transition-colors"
            title="Copy invite link"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isHost && (
            <>
              <button
                type="button"
                onClick={onPauseToggle}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isPaused
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25"
                    : "bg-amber-500/15 border-amber-500/40 text-amber-400 hover:bg-amber-500/25"
                }`}
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setEndConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/40 text-red-400 hover:bg-red-500/25 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>End</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center transition-colors"
            title={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <span className="text-emerald-400" title="Live connection">
            <Wifi className="w-4 h-4" />
          </span>

          <Link
            href="/"
            className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
            title="Back to Home"
          >
            <Home className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Main Current Player Card */}
      {bid && (
        <section className="rounded-2xl border border-neutral-800 bg-neutral-900/80 shadow-xl overflow-hidden">
          {/* Top Timer Bar */}
          <div className="h-1.5 w-full bg-neutral-800">
            <div
              style={{ width: `${timerPct}%` }}
              className={`h-full transition-all duration-500 ${
                bid.secondsRemaining <= 3 ? "bg-red-500" : "bg-amber-500"
              }`}
            />
          </div>

          <div className="p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              {/* Player Info */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                      ROLE_BADGE_STYLE[bid.player.role]
                    }`}
                  >
                    {bid.player.role}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-300">
                    {bid.player.nationality === "OS" ? (
                      <>
                        <Globe className="w-3.5 h-3.5 text-purple-400" />
                        <span>OS</span>
                      </>
                    ) : (
                      <span>🏏 IND</span>
                    )}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-400 font-mono text-[10px]">
                    {bid.player.setCode}
                  </span>
                  {bid.categoryLimitLakhs !== null && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-semibold">
                      <ShieldAlert className="w-3 h-3" />
                      Cap: {formatPriceLakhs(bid.categoryLimitLakhs)}
                    </span>
                  )}
                </div>

                <h1 className="font-display font-extrabold text-2xl md:text-3xl text-white">
                  {bid.player.name}
                </h1>
              </div>

              {/* Current Price + Highest Bidder + Timer */}
              <div className="flex items-center gap-3 ml-auto">
                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                    {bid.highestBidderTeam ? "BID" : "BASE"}
                  </div>
                  <div
                    className={`font-impact text-2xl md:text-3xl leading-none mt-0.5 ${
                      bid.highestBidderTeam ? "text-emerald-400" : "text-white"
                    }`}
                  >
                    {formatPriceLakhs(bid.currentBidLakhs)}
                  </div>
                </div>

                {bid.highestBidderTeam && (
                  <TeamBadge
                    teamId={bid.highestBidderTeam}
                    size="md"
                    shape="rounded"
                  />
                )}

                <div
                  className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center ${
                    isPaused
                      ? "border-amber-500/50 bg-amber-500/10 text-amber-400"
                      : bid.secondsRemaining <= 3
                      ? "border-red-500/60 bg-red-500/15 text-red-400"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-400"
                  }`}
                >
                  {isPaused ? (
                    <span className="font-mono font-bold text-[10px]">
                      PAUSED
                    </span>
                  ) : (
                    <>
                      <span className="font-impact text-xl leading-none">
                        {bid.secondsRemaining}
                      </span>
                      <span className="text-[9px] font-mono text-neutral-400 mt-0.5">
                        SEC
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {bidError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-1.5">
                {bidError}
              </p>
            )}

            {/* Purse + Bid Button + Players List Modal Trigger */}
            <div className="flex items-center gap-3">
              <div className="text-xs shrink-0">
                <span className="text-neutral-400">Purse: </span>
                <span className="font-mono font-bold text-emerald-400">
                  {myTeam
                    ? formatPriceLakhs(myTeam.remainingPurseLakhs)
                    : "—"}
                </span>
              </div>

              <button
                type="button"
                disabled={!canPlaceBid}
                onClick={onBid}
                className={`flex-1 py-3 px-4 rounded-xl font-display font-bold text-sm md:text-base transition-all cursor-pointer disabled:cursor-not-allowed ${
                  !canPlaceBid
                    ? "bg-neutral-800 text-neutral-400"
                    : !bid.highestBidderTeam
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20"
                    : nextBidCalc?.willReachCap
                    ? "bg-gradient-to-r from-amber-500 to-red-500 hover:brightness-105 text-black shadow-lg shadow-orange-500/30"
                    : "bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-105 text-black shadow-lg shadow-orange-500/25"
                }`}
              >
                {bidButtonText}
              </button>

              <button
                type="button"
                onClick={() => setStatsOpen(true)}
                className="w-11 h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                title="View Players List & Auction Stats"
              >
                <ListOrdered className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Last Sold / Cap-Sold Highlight Banner */}
      {room.lastSoldBanner && (
        <div
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
            room.lastSoldBanner.wonByCap
              ? "border-amber-500/45 bg-amber-500/10"
              : "border-emerald-500/40 bg-emerald-500/10"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <TeamBadge
              teamId={room.lastSoldBanner.teamId}
              size="sm"
              shape="rounded"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {room.lastSoldBanner.wonByCap
                  ? "CAP REACHED • AUTO-SOLD!"
                  : "SOLD!"}{" "}
                — {room.lastSoldBanner.player.name}
              </div>
              <div className="text-[11px] text-neutral-300">
                Won by {IPL_TEAM_MAP[room.lastSoldBanner.teamId].name}
              </div>
            </div>
          </div>
          <span className="font-impact text-lg text-emerald-400 shrink-0">
            {formatPriceLakhs(room.lastSoldBanner.player.soldPriceLakhs)}
          </span>
        </div>
      )}

      {/* Bottom Tabs Panel: Activity | Squad | Settings */}
      <section className="rounded-2xl border border-neutral-800 bg-neutral-900/70 overflow-hidden">
        <div className="grid grid-cols-3 border-b border-neutral-800 bg-neutral-950/40 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setBottomTab("activity")}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              bottomTab === "activity"
                ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Activity</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] font-mono">
              {room.activity.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBottomTab("squad")}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              bottomTab === "squad"
                ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Squad</span>
            <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] font-mono">
              {myTeam ? myTeam.squad.length : 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBottomTab("settings")}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              bottomTab === "settings"
                ? "bg-purple-500/15 text-purple-300 border border-purple-500/30"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>

        <div className="p-4">
          {bottomTab === "activity" && (
            <div className="space-y-3">
              <div className="h-56 overflow-y-auto space-y-2 pr-1">
                {room.activity.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-2 text-xs leading-relaxed"
                  >
                    {act.type === "bid" && (
                      <Gavel className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    {act.teamId && (
                      <TeamBadge
                        teamId={act.teamId}
                        size="xs"
                        shape="rounded"
                        className="mt-0.5"
                      />
                    )}
                    <div
                      className={
                        act.type === "start"
                          ? "text-amber-400 font-semibold"
                          : act.type === "unsold"
                          ? "text-red-400"
                          : act.type === "sold"
                          ? "text-emerald-400 font-semibold"
                          : act.type === "cap_sold"
                          ? "text-amber-300 font-semibold"
                          : act.type === "join"
                          ? "text-emerald-400"
                          : "text-neutral-300"
                      }
                    >
                      {act.type === "chat" ? (
                        <>
                          <span className="font-semibold text-amber-300 mr-1.5">
                            {act.actorName}:
                          </span>
                          <span className="text-neutral-200">{act.message}</span>
                        </>
                      ) : (
                        act.message
                      )}
                    </div>
                  </div>
                ))}
                <div ref={activityEndRef} />
              </div>

              {/* Quick reactions + chat input */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  {["🔥", "🔨", "💰", "👏", "😱"].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onSendChat(emoji)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-xs transition-colors"
                    >
                      {emoji}
                    </button>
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
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {bottomTab === "squad" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {IPL_TEAMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedSquadTeam(t.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                      selectedSquadTeam === t.id
                        ? "border-amber-500 bg-amber-500/15 text-amber-300"
                        : "border-neutral-800 bg-neutral-950/60 text-neutral-400 hover:text-white"
                    }`}
                  >
                    <TeamBadge teamId={t.id} size="xs" />
                    <span>{t.shortName}</span>
                  </button>
                ))}
              </div>
              <SquadViewer
                team={room.teams[selectedSquadTeam]}
                isYou={selectedSquadTeam === myTeamId}
              />
            </div>
          )}

          {bottomTab === "settings" && (
            <div className="space-y-3">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                ROOM SETTINGS
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">Bid Timer</span>
                  <span className="font-mono font-bold text-purple-400">
                    {room.bidTimerSeconds}s
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {BID_TIMER_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ bidTimerSeconds: sec })}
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

              {/* Active Category Bid Limits */}
              <div className="rounded-xl border border-amber-500/25 bg-neutral-950/60 p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Active Category Bid Limits</span>
                </div>
                {PLAYER_CATEGORIES.every(
                  (r) => room.categoryBidLimits[r] === null
                ) ? (
                  <p className="text-xs text-neutral-400">
                    No category limits set by host (Unlimited bidding).
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PLAYER_CATEGORIES.map((role) => {
                      const limit = room.categoryBidLimits[role];
                      return (
                        <div
                          key={role}
                          className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-2"
                        >
                          <div className="text-[10px] text-neutral-400">
                            {CATEGORY_LABELS[role]}
                          </div>
                          <div className="font-mono font-bold text-xs text-amber-300 mt-0.5">
                            {limit !== null
                              ? formatPriceLakhs(limit)
                              : "No limit"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 px-3.5 py-3 flex items-center justify-between text-xs">
                <span className="text-white font-semibold">Auction Mode</span>
                <span className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-300 font-semibold">
                  {AUCTION_MODE_MAP[room.mode]?.shortTitle}
                </span>
              </div>

              <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 px-3.5 py-3 flex items-center justify-between text-xs">
                <span className="text-white font-semibold">Starting Purse</span>
                <span className="font-mono font-bold text-emerald-400">
                  ₹{formatPriceLakhs(room.startingPurseLakhs)}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {statsOpen && (
        <AuctionStatsModal room={room} onClose={() => setStatsOpen(false)} />
      )}

      {endConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900 p-5 space-y-4 shadow-2xl">
            <h3 className="font-display font-bold text-lg text-white">
              End Auction?
            </h3>
            <p className="text-xs text-neutral-400">
              This will finalize all squads and open the Auction Complete summary for everyone in the room.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEndConfirmOpen(false)}
                className="py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setEndConfirmOpen(false);
                  onEndAuction();
                }}
                className="py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white transition-colors"
              >
                End Auction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
