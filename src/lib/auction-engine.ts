import {
  applyEndAuction,
  applyJoinRoom,
  applyPlaceBid,
  applyPostChat,
  applySelectTeam,
  applyStartAuction,
  applyTogglePause,
  applyUpdateSettings,
  createRoomState,
  generateUniqueCode,
  summarizeRoom,
  syncRoomClock,
} from "@/lib/auction-logic";
import {
  AuctionMode,
  AuctionRoomState,
  CategoryBidLimits,
  PublicRoomSummary,
  RoomVisibility,
  TeamId,
} from "@/types/auction";

type RoomListener = (room: AuctionRoomState) => void;

const globalStore = globalThis as unknown as {
  __iplAuctionRooms?: Map<string, AuctionRoomState>;
  __iplAuctionListeners?: Map<string, Set<RoomListener>>;
  __iplAuctionTicker?: ReturnType<typeof setInterval>;
};

const rooms: Map<string, AuctionRoomState> =
  globalStore.__iplAuctionRooms ?? new Map<string, AuctionRoomState>();
globalStore.__iplAuctionRooms = rooms;

const listeners: Map<string, Set<RoomListener>> =
  globalStore.__iplAuctionListeners ?? new Map<string, Set<RoomListener>>();
globalStore.__iplAuctionListeners = listeners;

function notifyRoom(room: AuctionRoomState): void {
  const set = listeners.get(room.code);
  if (!set) return;
  const snapshot = structuredClone(room);
  for (const cb of set) {
    try {
      cb(snapshot);
    } catch {
      // Ignore closed stream listener
    }
  }
}

function ensureTickerRunning(): void {
  if (globalStore.__iplAuctionTicker) return;
  globalStore.__iplAuctionTicker = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.status !== "live" || !room.currentBid) continue;
      syncRoomClock(room, now);
      notifyRoom(room);
    }
  }, 1000);
}

ensureTickerRunning();

export function subscribeToRoom(
  code: string,
  cb: RoomListener
): () => void {
  const upper = code.toUpperCase();
  let set = listeners.get(upper);
  if (!set) {
    set = new Set();
    listeners.set(upper, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
    if (set && set.size === 0) {
      listeners.delete(upper);
    }
  };
}

export function getRoom(code: string): AuctionRoomState | null {
  const room = rooms.get(code.toUpperCase()) ?? null;
  if (room) {
    syncRoomClock(room, Date.now());
  }
  return room;
}

export function listPublicRooms(): PublicRoomSummary[] {
  const list: PublicRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (room.visibility !== "public" || room.status === "completed") continue;
    list.push(summarizeRoom(room));
  }
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export function createRoom(params: {
  hostName: string;
  teamId: TeamId;
  visibility: RoomVisibility;
  mode: AuctionMode;
  categoryBidLimits?: Partial<CategoryBidLimits>;
  bidTimerSeconds?: number;
}): { room: AuctionRoomState; hostId: string } {
  const code = generateUniqueCode((c) => rooms.has(c));
  const { room, hostId } = createRoomState({ ...params, code });
  rooms.set(code, room);
  return { room: structuredClone(room), hostId };
}

export function joinRoom(params: {
  code: string;
  name: string;
  participantId?: string;
  preferredTeam?: TeamId;
}):
  | { ok: true; room: AuctionRoomState; participantId: string }
  | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) {
    return { ok: false, error: "Room not found. Please check the room code." };
  }
  const res = applyJoinRoom(room, params);
  if (!res.ok) return res;
  notifyRoom(room);
  return {
    ok: true,
    room: structuredClone(room),
    participantId: res.participantId,
  };
}

export function selectTeam(params: {
  code: string;
  participantId: string;
  teamId: TeamId;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applySelectTeam(room, params);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room) };
}

export function updateRoomSettings(params: {
  code: string;
  participantId: string;
  bidTimerSeconds?: number;
  startingPurseLakhs?: number;
  categoryBidLimits?: Partial<CategoryBidLimits>;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applyUpdateSettings(room, params);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room) };
}

export function startAuction(params: {
  code: string;
  participantId: string;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applyStartAuction(room, params.participantId);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room) };
}

export function togglePauseAuction(params: {
  code: string;
  participantId: string;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applyTogglePause(room, params.participantId);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room) };
}

export function endAuction(params: {
  code: string;
  participantId: string;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applyEndAuction(room, params.participantId);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room) };
}

export function placeBid(params: {
  code: string;
  participantId: string;
}):
  | { ok: true; room: AuctionRoomState; wonByCap: boolean }
  | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applyPlaceBid(room, params.participantId);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room), wonByCap: res.wonByCap };
}

export function postChatMessage(params: {
  code: string;
  participantId: string;
  message: string;
}): { ok: true; room: AuctionRoomState } | { ok: false; error: string } {
  const room = getRoom(params.code);
  if (!room) return { ok: false, error: "Room not found" };
  const res = applyPostChat(room, params.participantId, params.message);
  if (!res.ok) return res;
  notifyRoom(room);
  return { ok: true, room: structuredClone(room) };
}
