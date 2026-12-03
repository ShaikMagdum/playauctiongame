"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Radio,
  RefreshCw,
  Users,
  Zap,
  ShieldAlert,
} from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { SiteFooter } from "@/components/SiteFooter";
import { TeamBadge } from "@/components/TeamBadge";
import {
  AUCTION_MODE_MAP,
  formatPriceLakhs,
  IPL_TEAMS,
} from "@/lib/constants";
import { getSavedPlayerName, savePlayerName } from "@/lib/client-storage";
import { PublicRoomSummary } from "@/types/auction";

export default function BrowseRoomsPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<PublicRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<"live" | "waiting">("waiting");
  const [playerName, setPlayerName] = useState("");

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rooms", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.rooms)) {
        setRooms(data.rooms);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPlayerName(getSavedPlayerName());
    fetchRooms();
    const interval = setInterval(fetchRooms, 6000);
    return () => clearInterval(interval);
  }, [fetchRooms]);

  const liveRooms = rooms.filter(
    (r) => r.status === "live" || r.status === "paused"
  );
  const waitingRooms = rooms.filter((r) => r.status === "waiting");
  const visibleRooms = statusTab === "live" ? liveRooms : waitingRooms;

  const handleEnterRoom = (code: string) => {
    if (playerName.trim()) {
      savePlayerName(playerName.trim());
    }
    router.push(`/room/${code}`);
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col relative overflow-x-hidden">
      <AmbientBackground />

      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-display font-bold text-xl text-white">
                Live Auction Rooms
              </h1>
              <p className="text-xs text-neutral-400">
                {rooms.length} {rooms.length === 1 ? "room" : "rooms"} available
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchRooms}
              className="w-9 h-9 rounded-lg bg-neutral-900 border border-neutral-800 hover:border-neutral-700 flex items-center justify-center text-neutral-300 hover:text-white transition-colors"
              title="Refresh rooms"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs transition-colors"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Create</span>
            </Link>
          </div>
        </div>

        {/* Status Tabs (Cricket-only, no football filter) */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={() => setStatusTab("live")}
            className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              statusTab === "live"
                ? "border-red-500/60 bg-red-500/10 text-red-400"
                : "border-neutral-800 bg-neutral-900/60 text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Live Auctions ({liveRooms.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusTab("waiting")}
            className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              statusTab === "waiting"
                ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-400"
                : "border-neutral-800 bg-neutral-900/60 text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Waiting for Players ({waitingRooms.length})</span>
          </button>
        </div>

        {/* Your Name Box */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-3.5 mb-5">
          <label
            htmlFor="browse-name"
            className="block text-xs text-neutral-400 mb-1.5"
          >
            Your Name
          </label>
          <input
            id="browse-name"
            type="text"
            maxLength={20}
            value={playerName}
            onChange={(e) => {
              setPlayerName(e.target.value);
              savePlayerName(e.target.value);
            }}
            placeholder="Enter your name to join"
            className="w-full rounded-lg bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none px-3 py-2 text-sm text-white placeholder:text-neutral-500"
          />
        </div>

        {/* Rooms List */}
        {visibleRooms.length === 0 ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-10 text-center">
            <p className="font-display font-bold text-base text-neutral-200">
              No {statusTab === "live" ? "live" : "waiting"} public rooms right now
            </p>
            <p className="text-xs text-neutral-400 mt-1 mb-5">
              Create a new public IPL auction room and invite friends to join.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs transition-colors"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Create Auction Room</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {visibleRooms.map((room) => {
              const modeMeta = AUCTION_MODE_MAP[room.mode];
              const availableTeams = 10 - room.teamCount;
              const isLive = room.status !== "waiting";

              return (
                <div
                  key={room.code}
                  className="rounded-2xl border border-neutral-800 bg-neutral-900/70 overflow-hidden"
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                              isLive
                                ? "bg-red-500/20 text-red-400"
                                : "bg-emerald-500/20 text-emerald-400"
                            }`}
                          >
                            {isLive ? "LIVE" : "WAITING"}
                          </span>
                          <span className="font-mono font-bold text-xs text-amber-400 tracking-wider">
                            {room.code}
                          </span>
                        </div>
                        <h2 className="font-display font-bold text-base text-white">
                          {modeMeta?.title ?? "IPL Auction"}
                        </h2>
                        <p className="text-xs text-neutral-400">
                          {availableTeams} teams available
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="font-mono font-bold text-lg text-white">
                          {room.teamCount}
                          <span className="text-neutral-500">/10</span>
                        </div>
                        <div className="text-[10px] font-mono text-neutral-500 tracking-wider">
                          TEAMS
                        </div>
                      </div>
                    </div>

                    {/* Category Limits Summary */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] text-neutral-400">
                      <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                        <ShieldAlert className="w-3 h-3" />
                        Caps:
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 font-mono">
                        BAT {formatPriceLakhs(room.categoryBidLimits.Batsman)}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 font-mono">
                        BWL {formatPriceLakhs(room.categoryBidLimits.Bowler)}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 font-mono">
                        AR {formatPriceLakhs(room.categoryBidLimits["All-Rounder"])}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 font-mono">
                        WK {formatPriceLakhs(room.categoryBidLimits["Wicket-Keeper"])}
                      </span>
                    </div>

                    {/* 10 Team Circles */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {IPL_TEAMS.map((t) => {
                        const taken = room.takenTeams.includes(t.id);
                        return (
                          <div
                            key={t.id}
                            className={`rounded-full transition-opacity ${
                              taken ? "opacity-35 ring-1 ring-white/30" : "opacity-100"
                            }`}
                            title={
                              taken
                                ? `${t.name} (Taken)`
                                : `${t.name} (Available)`
                            }
                          >
                            <TeamBadge teamId={t.id} size="sm" />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEnterRoom(room.code)}
                    className="w-full py-2.5 bg-neutral-800/80 hover:bg-amber-500 hover:text-black text-neutral-200 text-xs font-semibold transition-colors border-t border-neutral-800 cursor-pointer"
                  >
                    {!playerName.trim()
                      ? "Enter your name or click to join"
                      : isLive
                      ? "Join / Spectate Room"
                      : "Join Waiting Room"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
