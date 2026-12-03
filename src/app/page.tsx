"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Flame,
  Gavel,
  Globe,
  HelpCircle,
  History,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Unlock,
  Users,
  X,
  Zap,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import {
  CategoryLimitsEditor,
  hasAnyCategoryLimit,
} from "@/components/CategoryLimitsEditor";
import { SiteFooter } from "@/components/SiteFooter";
import { TeamBadge } from "@/components/TeamBadge";
import {
  AUCTION_MODES,
  AUCTION_MODE_MAP,
  EMPTY_CATEGORY_BID_LIMITS,
  IPL_TEAMS,
  IPL_TEAM_MAP,
} from "@/lib/constants";
import {
  addRecentRoom,
  clearRecentRooms,
  formatRelativeTime,
  getRecentRooms,
  getSavedPlayerName,
  RecentRoomEntry,
  removeRecentRoom,
  savePlayerName,
  setRoomParticipantId,
} from "@/lib/client-storage";
import {
  AuctionMode,
  CategoryBidLimits,
  RoomVisibility,
  TeamId,
} from "@/types/auction";

export default function HomePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"new" | "recent">("new");
  const [step, setStep] = useState<1 | 2>(1);

  const [playerName, setPlayerName] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<TeamId>("MI");
  const [visibility, setVisibility] = useState<RoomVisibility>("public");
  const [limitsEnabled, setLimitsEnabled] = useState(false);
  const [categoryLimits, setCategoryLimits] = useState<CategoryBidLimits>({
    ...EMPTY_CATEGORY_BID_LIMITS,
  });

  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creatingMode, setCreatingMode] = useState<AuctionMode | null>(null);
  const [liveRoomsCount, setLiveRoomsCount] = useState<number>(0);
  const [recentRooms, setRecentRooms] = useState<RecentRoomEntry[]>([]);

  useEffect(() => {
    setPlayerName(getSavedPlayerName());
    setRecentRooms(getRecentRooms());

    fetch("/api/rooms")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.rooms)) {
          setLiveRoomsCount(data.rooms.length);
        }
      })
      .catch(() => {});
  }, []);

  const handleContinueToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = playerName.trim();
    if (!trimmed) {
      setError("Please enter your name first");
      return;
    }
    setError(null);
    savePlayerName(trimmed);
    setStep(2);
  };

  const handleCreateRoom = async (mode: AuctionMode) => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setError("Please enter your name");
      setStep(1);
      return;
    }
    if (limitsEnabled && !hasAnyCategoryLimit(categoryLimits)) {
      setError(
        "Please enter at least one category limit in Cr, or switch Category Bid Limits to Not Required."
      );
      return;
    }
    setCreatingMode(mode);
    setError(null);

    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hostName: trimmed,
          teamId: selectedTeam,
          visibility,
          mode,
          categoryBidLimits: limitsEnabled
            ? categoryLimits
            : EMPTY_CATEGORY_BID_LIMITS,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create room");
        setCreatingMode(null);
        return;
      }

      const roomCode = data.room.code as string;
      setRoomParticipantId(roomCode, data.participantId);
      addRecentRoom({
        code: roomCode,
        teamId: selectedTeam,
        mode,
        isCreator: true,
        playerName: trimmed,
        timestamp: Date.now(),
      });

      router.push(`/room/${roomCode}`);
    } catch {
      setError("Network error while creating room");
      setCreatingMode(null);
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean.length < 4) {
      setError("Enter a valid room code");
      return;
    }
    if (playerName.trim()) {
      savePlayerName(playerName.trim());
    }
    router.push(`/room/${clean}`);
  };

  const handleRemoveRecent = (code: string) => {
    setRecentRooms(removeRecentRoom(code));
  };

  const handleClearRecent = () => {
    clearRecentRooms();
    setRecentRooms([]);
    setActiveTab("new");
  };

  return (
    <div id="top" className="min-h-screen bg-neutral-950 flex flex-col relative overflow-x-hidden">
      <AmbientBackground />

      <main className="relative z-10 flex-1 flex flex-col items-center px-4 pt-8 md:pt-12 pb-16">
        {/* Hero + Main Card Container */}
        <div className="w-full max-w-[440px] md:max-w-xl lg:max-w-2xl relative">
          {/* Decorative Floating Red Cricket Ball */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.85, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.6 }}
            className="hidden sm:flex absolute -top-2 right-2 md:right-4 w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-red-500 to-red-700 shadow-lg shadow-red-900/40 items-center justify-center border border-red-400/30 select-none pointer-events-none"
          >
            <div className="w-full h-[2px] border-t border-b border-dashed border-white/70 -rotate-35 scale-x-95" />
          </motion.div>

          {/* Hero Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium mb-4">
              <Gavel className="w-3.5 h-3.5" />
              <span>IPL 2026 Auction Ready</span>
            </div>

            <h1 className="font-display font-black text-4xl sm:text-5xl md:text-6xl tracking-tight text-white leading-[1.06]">
              Play IPL Auction
              <span className="block font-impact tracking-wide text-4xl sm:text-5xl md:text-6xl mt-1 bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 bg-clip-text text-transparent">
                with Friends
              </span>
            </h1>
          </div>

          {/* Info Strip */}
          <div className="mb-4">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs md:text-sm font-medium text-amber-200">
                <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                <span>2026 Official List • 350 players • Category Bid Caps</span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/25 text-amber-300 text-[10px] font-mono font-bold uppercase tracking-wider shrink-0">
                NEW
              </span>
            </div>
          </div>

          {/* Main Interactive Card */}
          <div className="bg-neutral-900/70 backdrop-blur-xl border border-neutral-800 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
            {/* Recent Games Header Tabs */}
            {recentRooms.length > 0 && (
              <div className="grid grid-cols-2 border-b border-neutral-800 bg-neutral-950/40">
                <button
                  type="button"
                  onClick={() => setActiveTab("new")}
                  className={`flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-semibold transition-colors border-b-2 ${
                    activeTab === "new"
                      ? "text-amber-400 border-amber-500 bg-amber-500/5"
                      : "text-neutral-400 border-transparent hover:text-neutral-200"
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>New Game</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("recent")}
                  className={`flex items-center justify-center gap-2 py-3 text-xs md:text-sm font-semibold transition-colors border-b-2 ${
                    activeTab === "recent"
                      ? "text-amber-400 border-amber-500 bg-amber-500/5"
                      : "text-neutral-400 border-transparent hover:text-neutral-200"
                  }`}
                >
                  <History className="w-4 h-4" />
                  <span>Recent ({recentRooms.length})</span>
                </button>
              </div>
            )}

            <div className="p-5 md:p-6">
              {activeTab === "recent" && recentRooms.length > 0 ? (
                <div className="space-y-3">
                  {recentRooms.map((entry) => (
                    <div
                      key={entry.code}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950/60 p-3 hover:border-neutral-700 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <TeamBadge teamId={entry.teamId} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm text-amber-400 tracking-wider">
                              {entry.code}
                            </span>
                            {entry.isCreator && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                                Creator
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-400 truncate">
                            {formatRelativeTime(entry.timestamp)} •{" "}
                            {AUCTION_MODE_MAP[entry.mode]?.shortTitle ??
                              "IPL Auction"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={`/room/${entry.code}`}
                          className="w-9 h-9 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 flex items-center justify-center transition-colors"
                          title="Rejoin room"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemoveRecent(entry.code)}
                          className="w-9 h-9 rounded-lg bg-neutral-900 hover:bg-red-500/15 border border-neutral-800 hover:border-red-500/30 text-neutral-500 hover:text-red-400 flex items-center justify-center transition-colors"
                          title="Remove from recent"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={handleClearRecent}
                      className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear all history</span>
                    </button>
                  </div>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.form
                      key="step-1"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.2 }}
                      onSubmit={handleContinueToStep2}
                      className="space-y-5"
                    >
                      {/* Name Input */}
                      <div>
                        <label
                          htmlFor="player-name"
                          className="block text-xs font-medium text-neutral-300 mb-2"
                        >
                          Your Name
                        </label>
                        <input
                          id="player-name"
                          type="text"
                          maxLength={20}
                          value={playerName}
                          onChange={(e) => {
                            setPlayerName(e.target.value);
                            if (error) setError(null);
                          }}
                          placeholder="Enter your name"
                          className="w-full rounded-xl bg-neutral-950/80 border border-neutral-800 focus:border-amber-500 focus:outline-none px-4 py-3 text-sm text-white placeholder:text-neutral-500 transition-colors"
                        />
                      </div>

                      {/* Choose Your Team */}
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="text-xs font-medium text-neutral-300">
                            Choose Your Team
                          </span>
                          <span className="text-xs font-medium text-amber-400">
                            {IPL_TEAM_MAP[selectedTeam].name}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 md:grid-cols-10 gap-2 md:gap-2.5 justify-items-center">
                          {IPL_TEAMS.map((team) => {
                            const isSelected = selectedTeam === team.id;
                            return (
                              <button
                                key={team.id}
                                type="button"
                                onClick={() => setSelectedTeam(team.id)}
                                className={`relative rounded-full transition-all duration-150 focus:outline-none ${
                                  isSelected
                                    ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-neutral-900 scale-110"
                                    : "opacity-80 hover:opacity-100 hover:scale-105"
                                }`}
                                title={team.name}
                              >
                                <TeamBadge teamId={team.id} size="md" />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {error && (
                        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
                          {error}
                        </p>
                      )}

                      {/* Primary CTA */}
                      <div className="space-y-2.5 pt-1">
                        <button
                          type="submit"
                          className="animate-shimmer w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 text-black font-display font-bold text-base shadow-lg shadow-orange-500/25 hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Zap className="w-4 h-4 fill-current" />
                          <span>Create Room</span>
                        </button>

                        <Link
                          href="/browse"
                          className="w-full py-3 px-4 rounded-xl bg-neutral-800/70 hover:bg-neutral-800 border border-neutral-700/80 text-neutral-200 font-medium text-sm transition-colors flex items-center justify-center gap-2"
                        >
                          <Globe className="w-4 h-4 text-neutral-400" />
                          <span>Browse Live Auction Rooms</span>
                          {liveRoomsCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs font-bold">
                              {liveRoomsCount}
                            </span>
                          )}
                        </Link>
                      </div>

                      {/* Quick Join by Code */}
                      <div className="pt-2 border-t border-neutral-800/80">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={8}
                            value={joinCode}
                            onChange={(e) =>
                              setJoinCode(e.target.value.toUpperCase())
                            }
                            placeholder="Or enter room code (e.g. S6CGUL)"
                            className="flex-1 rounded-lg bg-neutral-950/70 border border-neutral-800 focus:border-amber-500 focus:outline-none px-3 py-2 text-xs font-mono uppercase tracking-wider text-white placeholder:text-neutral-500 placeholder:normal-case placeholder:tracking-normal"
                          />
                          <button
                            type="button"
                            onClick={handleJoinByCode}
                            className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-white transition-colors"
                          >
                            Join
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.div
                      key="step-2"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      {/* Step 2 Header */}
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-white transition-colors"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>Back</span>
                        </button>
                        <div className="flex items-center gap-2">
                          <TeamBadge teamId={selectedTeam} size="sm" />
                          <span className="text-sm font-medium text-neutral-200">
                            {playerName.trim()}
                          </span>
                        </div>
                      </div>

                      {/* Public vs Private Visibility */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setVisibility("public")}
                          className={`rounded-xl border p-3 text-left transition-all ${
                            visibility === "public"
                              ? "border-emerald-500/70 bg-emerald-500/10"
                              : "border-neutral-800 bg-neutral-950/60 hover:border-neutral-700"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                            <Unlock
                              className={`w-3.5 h-3.5 ${
                                visibility === "public"
                                  ? "text-emerald-400"
                                  : "text-neutral-400"
                              }`}
                            />
                            <span
                              className={
                                visibility === "public"
                                  ? "text-emerald-400"
                                  : "text-white"
                              }
                            >
                              Public
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-400 mt-0.5">
                            Anyone can find &amp; join
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setVisibility("private")}
                          className={`rounded-xl border p-3 text-left transition-all ${
                            visibility === "private"
                              ? "border-amber-500/70 bg-amber-500/10"
                              : "border-neutral-800 bg-neutral-950/60 hover:border-neutral-700"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                            <Lock
                              className={`w-3.5 h-3.5 ${
                                visibility === "private"
                                  ? "text-amber-400"
                                  : "text-neutral-400"
                              }`}
                            />
                            <span
                              className={
                                visibility === "private"
                                  ? "text-amber-400"
                                  : "text-white"
                              }
                            >
                              Private
                            </span>
                          </div>
                          <p className="text-[11px] text-neutral-400 mt-0.5">
                            Only people you invite
                          </p>
                        </button>
                      </div>

                      {/* Host/Admin Category Bid Limits Configuration */}
                      <CategoryLimitsEditor
                        limits={categoryLimits}
                        enabled={limitsEnabled}
                        onToggleEnabled={(next) => {
                          setLimitsEnabled(next);
                          if (error) setError(null);
                        }}
                        onChange={(next) => {
                          setCategoryLimits(next);
                          if (error) setError(null);
                        }}
                      />

                      {error && (
                        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
                          {error}
                        </p>
                      )}

                      {/* Auction Mode Selection (creates room on click) */}
                      <div>
                        <p className="text-xs font-medium text-neutral-300 mb-2">
                          Auction Mode
                        </p>
                        <div className="space-y-2.5">
                          {AUCTION_MODES.map((mode) => {
                            const isLoading = creatingMode === mode.id;
                            const cardBorder =
                              mode.id === "mini-2026"
                                ? "border-amber-500/35 bg-amber-500/5 hover:border-amber-500/70"
                                : mode.id === "legends-upgraded"
                                ? "border-amber-600/35 bg-amber-600/5 hover:border-amber-500/70"
                                : mode.id === "legends"
                                ? "border-purple-500/35 bg-purple-500/5 hover:border-purple-400/70"
                                : "border-neutral-800 bg-neutral-950/60 hover:border-neutral-600";

                            const iconBg =
                              mode.id === "mini-2026"
                                ? "bg-amber-500/15 text-amber-400"
                                : mode.id === "legends-upgraded"
                                ? "bg-amber-600/20 text-amber-400"
                                : mode.id === "legends"
                                ? "bg-purple-500/15 text-purple-400"
                                : "bg-neutral-800 text-neutral-300";

                            return (
                              <button
                                key={mode.id}
                                type="button"
                                disabled={creatingMode !== null}
                                onClick={() => handleCreateRoom(mode.id)}
                                className={`w-full rounded-xl border p-3.5 text-left transition-all flex items-center gap-3.5 cursor-pointer disabled:opacity-60 ${cardBorder}`}
                              >
                                <div
                                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}
                                >
                                  {mode.icon === "calendar" && (
                                    <Calendar className="w-5 h-5" />
                                  )}
                                  {mode.icon === "trophy" && (
                                    <Trophy className="w-5 h-5" />
                                  )}
                                  {mode.icon === "award" && (
                                    <Award className="w-5 h-5" />
                                  )}
                                  {mode.icon === "sparkles" && (
                                    <Sparkles className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-display font-bold text-sm md:text-base text-white">
                                      {isLoading
                                        ? "Creating Room..."
                                        : mode.title}
                                    </span>
                                    {mode.badge && (
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                          mode.badgeStyle === "gold"
                                            ? "bg-amber-500 text-black"
                                            : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                        }`}
                                      >
                                        {mode.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-neutral-400 mt-0.5">
                                    {mode.subtitle}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>

        {/* Below-the-fold Marketing & Guide Sections */}
        <div className="w-full max-w-4xl mx-auto mt-20 space-y-16">
          {/* Why Play IPL Auction Game? */}
          <section>
            <div className="text-center mb-8">
              <h2 className="font-display font-bold text-2xl md:text-3xl text-white">
                Why Play IPL Auction Game?
              </h2>
              <p className="text-sm text-neutral-400 mt-2">
                Real-time multiplayer cricket auctions built for IPL fans
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  icon: Users,
                  title: "Play with Friends",
                  desc: "Create private or public rooms for up to 10 IPL franchises and bid live together.",
                },
                {
                  icon: Zap,
                  title: "Real-Time Bidding",
                  desc: "Instant live updates across every connected player with official IPL bid increments.",
                },
                {
                  icon: Calendar,
                  title: "2026 Official Player List",
                  desc: "350 players across 42 sets with authentic team retentions and starting purses.",
                },
                {
                  icon: ShieldCheck,
                  title: "Optional Category Caps",
                  desc: "Hosts decide whether limits are needed—set custom caps per role when creating a room with auto-win at cap.",
                },
                {
                  icon: Timer,
                  title: "Authentic Timer System",
                  desc: "Configurable 5s–25s countdown timer that resets on every counter-bid.",
                },
                {
                  icon: Smartphone,
                  title: "No Sign Up Required",
                  desc: "Jump straight into a room with your name and favorite team on any device.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-5 hover:border-neutral-700 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-display font-bold text-base text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* How to Play IPL Auction */}
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="font-display font-bold text-2xl text-white">
                  How to Play IPL Auction
                </h2>
                <p className="text-sm text-neutral-400 mt-1">
                  Get started in 3 simple steps
                </p>
              </div>
              <Link
                href="/how-to-play"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors"
              >
                <span>Read full guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  num: "1",
                  title: "Create & Set Caps",
                  desc: "Enter your name, pick your IPL franchise, set Public/Private visibility, and customize per-category bid limits.",
                },
                {
                  num: "2",
                  title: "Invite Your Friends",
                  desc: "Share your 6-letter room code or link so friends can claim the remaining IPL franchises.",
                },
                {
                  num: "3",
                  title: "Bid & Win Squads",
                  desc: "Outbid rivals before the timer hits zero—or hit the category cap to automatically claim the player.",
                },
              ].map((s) => (
                <div
                  key={s.num}
                  className="rounded-xl border border-neutral-800 bg-neutral-950/60 p-4"
                >
                  <div className="w-8 h-8 rounded-full bg-amber-500 text-black font-impact text-base flex items-center justify-center mb-3">
                    {s.num}
                  </div>
                  <h3 className="font-display font-bold text-sm text-white">
                    {s.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Choose Your Auction Mode */}
          <section>
            <h2 className="font-display font-bold text-2xl text-white text-center mb-6">
              Choose Your Auction Mode
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    IPL 2026 Mock Auction
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                    Official List
                  </span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Includes authentic 2026 retained squads and remaining purses for all 10 IPL franchises, plus 350 auction players grouped into official sets (BA1, AL1, WK1, FA1, SP1, and uncapped sets).
                </p>
              </div>

              <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    Mega Auction &amp; Legends
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 text-[10px] font-semibold">
                    ₹120 Cr Purse
                  </span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Start with a clean slate and full ₹120 Cr budget. Bid on every IPL superstar from scratch—or switch to Legends Upgraded for all-time IPL icons from 2008 to 2025.
                </p>
              </div>
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section>
            <h2 className="font-display font-bold text-2xl text-white text-center mb-6">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-neutral-800 rounded-2xl border border-neutral-800 bg-neutral-900/40 px-5">
              {[
                {
                  q: "How do Category Bid Limits work?",
                  a: "There are no forced default limits. When creating a room, the host chooses whether category limits are needed and manually sets caps for Batters, Bowlers, All-Rounders, or Wicket-Keepers. Once a bid reaches a set cap, no further bids are accepted and the highest bidder takes the player automatically.",
                },
                {
                  q: "Can the host change category limits after creating?",
                  a: "Yes! In the pre-auction lobby Settings tab, the host/admin can update category bid caps, bid timer duration, and starting purse before clicking Start.",
                },
                {
                  q: "Can I play with friends anywhere?",
                  a: "Absolutely! Create a private or public room, share the room code or invite link with your friends, and bid together in real time.",
                },
                {
                  q: "What is the difference between Mini and Mega auction?",
                  a: "The 2026 Mock Auction uses the official IPL 2026 player list with real retentions and base prices. The Mega Auction gives every team a full ₹120 Cr budget with no pre-retained players.",
                },
                {
                  q: "How does the bidding timer work?",
                  a: "Each bid has a countdown timer (5s to 25s). If you place a bid, the timer resets to give others a chance to counter—unless the category bid cap is reached, which immediately awards the player.",
                },
                {
                  q: "Do I need an account to play?",
                  a: "No sign up is required. Just enter your name, choose an IPL team, and start bidding.",
                },
              ].map((faq) => (
                <div key={faq.q} className="py-4">
                  <div className="flex items-start gap-2.5">
                    <HelpCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-display font-semibold text-sm text-white">
                        {faq.q}
                      </h3>
                      <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom CTA Banner */}
          <section className="rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-red-500/15 p-8 text-center">
            <h2 className="font-display font-extrabold text-2xl md:text-3xl text-white">
              Ready to Build Your Dream Team?
            </h2>
            <p className="text-xs md:text-sm text-neutral-300 mt-2 max-w-md mx-auto">
              Create your room now, configure your category caps, and experience the thrill of the IPL auction.
            </p>
            <a
              href="#top"
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-display font-bold text-sm shadow-lg shadow-orange-500/25 hover:brightness-105 transition-all"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Start Playing Now</span>
            </a>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
