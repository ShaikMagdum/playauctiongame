"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, ShieldAlert, Zap } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";
import { SiteFooter } from "@/components/SiteFooter";
import { TeamBadge } from "@/components/TeamBadge";
import { AuctionCompleteView } from "@/components/room/AuctionCompleteView";
import { LiveAuctionView } from "@/components/room/LiveAuctionView";
import { RoomLobby } from "@/components/room/RoomLobby";
import {
  addRecentRoom,
  getRoomParticipantId,
  getSavedPlayerName,
  savePlayerName,
  setRoomParticipantId,
} from "@/lib/client-storage";
import {
  AUCTION_MODE_MAP,
  formatPriceLakhs,
  IPL_TEAMS,
} from "@/lib/constants";
import {
  AuctionRoomState,
  CategoryBidLimits,
  TeamId,
} from "@/types/auction";

function resolveRoomCode(paramCode?: string | string[]): string {
  if (typeof paramCode === "string" && paramCode.trim()) {
    return paramCode.trim().toUpperCase();
  }
  if (typeof window !== "undefined") {
    const match = window.location.pathname.match(/\/room\/([^/?#]+)/i);
    if (match?.[1]) return decodeURIComponent(match[1]).toUpperCase();
    const q = new URLSearchParams(window.location.search).get("code");
    if (q) return q.trim().toUpperCase();
  }
  return "";
}

export function RoomClient() {
  const params = useParams<{ code?: string }>();
  const [roomCode, setRoomCode] = useState<string>(() =>
    typeof params?.code === "string" ? params.code.trim().toUpperCase() : ""
  );

  const [room, setRoom] = useState<AuctionRoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [participantId, setParticipantId] = useState<string | null>(null);

  const [joinName, setJoinName] = useState("");
  const [joinTeam, setJoinTeam] = useState<TeamId | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [bidError, setBidError] = useState<string | null>(null);

  const isEdgeModeRef = useRef(false);
  const roomStatusRef = useRef<AuctionRoomState["status"] | null>(null);

  useEffect(() => {
    const resolved = resolveRoomCode(params?.code);
    setRoomCode(resolved);
    setJoinName(getSavedPlayerName());
    if (resolved) {
      setParticipantId(getRoomParticipantId(resolved));
    }
  }, [params?.code]);

  useEffect(() => {
    roomStatusRef.current = room?.status ?? null;
  }, [room?.status]);

  // Initial room fetch + real-time sync (SSE on Node, fast 1s sync polling on Cloudflare Pages)
  useEffect(() => {
    if (!roomCode) return;

    let closed = false;
    let eventSource: EventSource | null = null;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    const schedulePoll = () => {
      if (closed) return;
      const delay = roomStatusRef.current === "live" ? 1000 : 2500;
      pollTimer = setTimeout(async () => {
        try {
          const res = await fetch(`/api/rooms/${roomCode}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const data = await res.json();
            if (!closed && data.room) {
              setRoom(data.room);
            }
          }
        } catch {
          // ignore transient network errors
        } finally {
          schedulePoll();
        }
      }, delay);
    };

    fetch(`/api/rooms/${roomCode}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          if (!closed) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }
        const isEdge =
          res.headers.get("X-Edge-Runtime") === "cloudflare-pages";
        isEdgeModeRef.current = isEdge;

        const data = await res.json();
        if (!closed && data.room) {
          setRoom(data.room);
          roomStatusRef.current = data.room.status;
          setLoading(false);

          const firstOpen = IPL_TEAMS.find(
            (t) => data.room.teams[t.id]?.ownerId === null
          );
          if (firstOpen) {
            setJoinTeam(firstOpen.id);
          }

          if (isEdge) {
            schedulePoll();
          } else {
            eventSource = new EventSource(`/api/rooms/${roomCode}/events`);
            eventSource.onmessage = (evt) => {
              try {
                const updated = JSON.parse(evt.data) as AuctionRoomState;
                if (!closed) {
                  setRoom(updated);
                }
              } catch {
                // ignore malformed chunk
              }
            };
            eventSource.onerror = () => {
              eventSource?.close();
              schedulePoll();
            };
          }
        }
      })
      .catch(() => {
        if (!closed) {
          setNotFound(true);
          setLoading(false);
        }
      });

    return () => {
      closed = true;
      eventSource?.close();
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [roomCode]);

  const sendAction = useCallback(
    async (payload: Record<string, unknown>) => {
      const res = await fetch(`/api/rooms/${roomCode}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Action failed");
      }
      if (data.room) {
        setRoom(data.room);
      }
      return data;
    },
    [roomCode]
  );

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinName.trim();
    if (!clean) {
      setJoinError("Please enter your name");
      return;
    }
    setJoining(true);
    setJoinError(null);
    savePlayerName(clean);

    try {
      const data = await sendAction({
        action: "join",
        name: clean,
        participantId,
        preferredTeam: joinTeam ?? undefined,
      });
      setParticipantId(data.participantId);
      setRoomParticipantId(roomCode, data.participantId);
      if (data.room) {
        const myParticipant = (
          data.room as AuctionRoomState
        ).participants.find((p) => p.participantId === data.participantId);
        addRecentRoom({
          code: roomCode,
          teamId: myParticipant?.teamId ?? joinTeam ?? "MI",
          mode: data.room.mode,
          isCreator: data.room.hostId === data.participantId,
          playerName: clean,
          timestamp: Date.now(),
        });
      }
    } catch (err) {
      setJoinError(
        err instanceof Error ? err.message : "Could not join room"
      );
    } finally {
      setJoining(false);
    }
  };

  const handleSelectTeam = async (teamId: TeamId) => {
    if (!participantId) return;
    try {
      await sendAction({ action: "selectTeam", participantId, teamId });
    } catch {
      // ignore
    }
  };

  const handleStartAuction = async () => {
    if (!participantId) return;
    try {
      await sendAction({ action: "start", participantId });
    } catch {
      // ignore
    }
  };

  const handlePauseToggle = async () => {
    if (!participantId) return;
    try {
      await sendAction({ action: "pauseToggle", participantId });
    } catch {
      // ignore
    }
  };

  const handleEndAuction = async () => {
    if (!participantId) return;
    try {
      await sendAction({ action: "end", participantId });
    } catch {
      // ignore
    }
  };

  const handleBid = async () => {
    if (!participantId) return;
    setBidError(null);
    try {
      await sendAction({ action: "bid", participantId });
    } catch (err) {
      setBidError(err instanceof Error ? err.message : "Bid rejected");
      setTimeout(() => setBidError(null), 2500);
    }
  };

  const handleUpdateSettings = async (patch: {
    bidTimerSeconds?: number;
    startingPurseLakhs?: number;
    categoryBidLimits?: CategoryBidLimits;
  }) => {
    if (!participantId) return;
    try {
      await sendAction({
        action: "updateSettings",
        participantId,
        ...patch,
      });
    } catch {
      // ignore
    }
  };

  const handleSendChat = async (message: string) => {
    if (!participantId) return;
    try {
      await sendAction({ action: "chat", participantId, message });
    } catch {
      // ignore
    }
  };

  const isMember =
    Boolean(participantId) &&
    Boolean(room?.participants.some((p) => p.participantId === participantId));

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col relative overflow-x-hidden">
      <AmbientBackground />

      <main className="relative z-10 flex-1 flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="flex items-center gap-2.5 text-sm text-neutral-400">
              <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
              <span>Loading room {roomCode}...</span>
            </div>
          </div>
        ) : notFound || !room ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/70 p-6 text-center space-y-4">
              <h1 className="font-display font-bold text-xl text-white">
                Room Not Found
              </h1>
              <p className="text-xs text-neutral-400">
                Room <span className="font-mono text-amber-400">{roomCode}</span>{" "}
                does not exist or has expired.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-display font-bold text-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        ) : !isMember ? (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900/80 backdrop-blur-xl p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <Link
                  href="/"
                  className="text-xs text-neutral-400 hover:text-white inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Home</span>
                </Link>
                <span className="font-mono font-bold text-sm text-amber-400">
                  Room: {room.code}
                </span>
              </div>

              <div>
                <h1 className="font-display font-extrabold text-xl text-white">
                  Join {AUCTION_MODE_MAP[room.mode]?.title}
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                  Hosted by {room.hostName} •{" "}
                  {room.status === "waiting"
                    ? "Waiting in Lobby"
                    : "Live Auction"}
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-400">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Room Category Bid Caps</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-neutral-300">
                  <span className="px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800">
                    Batter: {formatPriceLakhs(room.categoryBidLimits.Batsman)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800">
                    Bowler: {formatPriceLakhs(room.categoryBidLimits.Bowler)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800">
                    AR:{" "}
                    {formatPriceLakhs(room.categoryBidLimits["All-Rounder"])}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-neutral-950 border border-neutral-800">
                    WK:{" "}
                    {formatPriceLakhs(room.categoryBidLimits["Wicket-Keeper"])}
                  </span>
                </div>
              </div>

              <form onSubmit={handleJoinSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="join-name"
                    className="block text-xs font-medium text-neutral-300 mb-1.5"
                  >
                    Your Name
                  </label>
                  <input
                    id="join-name"
                    type="text"
                    maxLength={20}
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-xl bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-2">
                    Pick an Available Team (or Spectate)
                  </label>
                  <div className="grid grid-cols-5 gap-2 justify-items-center">
                    {IPL_TEAMS.map((t) => {
                      const taken = room.teams[t.id].ownerId !== null;
                      const selected = joinTeam === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={taken}
                          onClick={() => setJoinTeam(t.id)}
                          className={`rounded-full transition-all ${
                            taken
                              ? "opacity-25 cursor-not-allowed"
                              : selected
                              ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-neutral-900 scale-110"
                              : "opacity-80 hover:opacity-100"
                          }`}
                          title={taken ? `${t.name} (Taken)` : t.name}
                        >
                          <TeamBadge teamId={t.id} size="md" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {joinError && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
                    {joinError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={joining}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Zap className="w-4 h-4 fill-current" />
                  <span>{joining ? "Joining..." : "Enter Auction Room"}</span>
                </button>
              </form>
            </div>
          </div>
        ) : room.status === "waiting" ? (
          <RoomLobby
            room={room}
            participantId={participantId!}
            onSelectTeam={handleSelectTeam}
            onStartAuction={handleStartAuction}
            onUpdateSettings={handleUpdateSettings}
            onSendChat={handleSendChat}
          />
        ) : room.status === "completed" ? (
          <AuctionCompleteView
            room={room}
            participantId={participantId!}
            onSendChat={handleSendChat}
          />
        ) : (
          <LiveAuctionView
            room={room}
            participantId={participantId!}
            onBid={handleBid}
            onPauseToggle={handlePauseToggle}
            onEndAuction={handleEndAuction}
            onUpdateSettings={handleUpdateSettings}
            onSendChat={handleSendChat}
            bidError={bidError}
          />
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
