import { AuctionMode, TeamId } from "@/types/auction";

export interface RecentRoomEntry {
  code: string;
  teamId: TeamId;
  mode: AuctionMode;
  isCreator: boolean;
  playerName: string;
  timestamp: number;
}

const RECENT_KEY = "ipl_auction_recent_rooms_v1";
const SESSIONS_KEY = "ipl_auction_sessions_v1";
const NAME_KEY = "ipl_auction_player_name_v1";

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function savePlayerName(name: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(NAME_KEY, name);
}

export function getRecentRooms(): RecentRoomEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRecentRoom(entry: RecentRoomEntry): RecentRoomEntry[] {
  if (typeof window === "undefined") return [];
  const current = getRecentRooms().filter((r) => r.code !== entry.code);
  const updated = [entry, ...current].slice(0, 12);
  localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  return updated;
}

export function removeRecentRoom(code: string): RecentRoomEntry[] {
  if (typeof window === "undefined") return [];
  const updated = getRecentRooms().filter((r) => r.code !== code);
  localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  return updated;
}

export function clearRecentRooms(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(RECENT_KEY);
}

export function getRoomParticipantId(code: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[code.toUpperCase()] ?? null;
  } catch {
    return null;
  }
}

export function setRoomParticipantId(code: string, participantId: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[code.toUpperCase()] = participantId;
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
