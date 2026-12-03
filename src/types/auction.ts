export type PlayerCategory =
  | "Batsman"
  | "Bowler"
  | "All-Rounder"
  | "Wicket-Keeper";

export type TeamId =
  | "MI"
  | "CSK"
  | "RCB"
  | "KKR"
  | "DC"
  | "PBKS"
  | "RR"
  | "SRH"
  | "GT"
  | "LSG";

export type AuctionMode =
  | "mini-2026"
  | "legends-upgraded"
  | "legends"
  | "mega";

export type RoomVisibility = "public" | "private";

export type RoomStatus = "waiting" | "live" | "paused" | "completed";

export type CategoryBidLimits = Record<PlayerCategory, number | null>;

export interface IPLTeamInfo {
  id: TeamId;
  shortName: TeamId;
  name: string;
  city: string;
  color: string;
  textColor: string;
}

export interface AuctionPlayer {
  id: string;
  name: string;
  role: PlayerCategory;
  nationality: "IND" | "OS";
  country?: string;
  basePriceLakhs: number;
  setCode: string;
  setLabel?: string;
  retainedTeam?: TeamId;
  retainedPriceLakhs?: number;
}

export interface SoldPlayer extends AuctionPlayer {
  soldTo: TeamId;
  soldPriceLakhs: number;
  isRetained?: boolean;
  wonByCap?: boolean;
}

export interface RoomParticipant {
  participantId: string;
  name: string;
  teamId: TeamId | null;
  isHost: boolean;
  joinedAt: number;
  lastSeenAt: number;
}

export interface TeamState {
  teamId: TeamId;
  ownerName: string | null;
  ownerId: string | null;
  startingPurseLakhs: number;
  remainingPurseLakhs: number;
  squad: SoldPlayer[];
}

export interface ActivityEntry {
  id: string;
  type:
    | "join"
    | "team"
    | "start"
    | "bid"
    | "sold"
    | "cap_sold"
    | "unsold"
    | "pause"
    | "resume"
    | "end"
    | "chat"
    | "settings";
  timestamp: number;
  message: string;
  actorName?: string;
  teamId?: TeamId;
  amountLakhs?: number;
  playerName?: string;
  playerRole?: PlayerCategory;
  gifUrl?: string;
}

export interface CurrentBidState {
  player: AuctionPlayer;
  currentBidLakhs: number;
  highestBidderTeam: TeamId | null;
  highestBidderName: string | null;
  bidCount: number;
  secondsRemaining: number;
  turnEndsAt?: number;
  capReached: boolean;
  categoryLimitLakhs: number | null;
}

export interface AuctionRoomState {
  code: string;
  hostId: string;
  hostName: string;
  visibility: RoomVisibility;
  mode: AuctionMode;
  status: RoomStatus;
  createdAt: number;
  bidTimerSeconds: number;
  startingPurseLakhs: number;
  categoryBidLimits: CategoryBidLimits;
  participants: RoomParticipant[];
  teams: Record<TeamId, TeamState>;
  upcomingQueue: AuctionPlayer[];
  currentBid: CurrentBidState | null;
  soldPlayers: SoldPlayer[];
  unsoldPlayers: AuctionPlayer[];
  activity: ActivityEntry[];
  lastSoldBanner: {
    player: SoldPlayer;
    teamId: TeamId;
    wonByCap: boolean;
    timestamp: number;
  } | null;
}

export interface PublicRoomSummary {
  code: string;
  mode: AuctionMode;
  status: RoomStatus;
  visibility: RoomVisibility;
  takenTeams: TeamId[];
  teamCount: number;
  participantCount: number;
  createdAt: number;
  categoryBidLimits: CategoryBidLimits;
}
