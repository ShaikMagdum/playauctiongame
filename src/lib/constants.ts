import {
  AuctionMode,
  CategoryBidLimits,
  IPLTeamInfo,
  PlayerCategory,
  TeamId,
} from "@/types/auction";

export const PLAYER_CATEGORIES: PlayerCategory[] = [
  "Batsman",
  "Bowler",
  "All-Rounder",
  "Wicket-Keeper",
];

export const CATEGORY_LABELS: Record<PlayerCategory, string> = {
  Batsman: "Batter",
  Bowler: "Bowler",
  "All-Rounder": "All-Rounder",
  "Wicket-Keeper": "Wicket-Keeper",
};

export const CATEGORY_PLURAL_LABELS: Record<PlayerCategory, string> = {
  "Wicket-Keeper": "WICKET-KEEPERS",
  Batsman: "BATSMEN",
  "All-Rounder": "ALL-ROUNDERS",
  Bowler: "BOWLERS",
};

export const EMPTY_CATEGORY_BID_LIMITS: CategoryBidLimits = {
  Batsman: null,
  Bowler: null,
  "All-Rounder": null,
  "Wicket-Keeper": null,
};

export const IPL_TEAMS: IPLTeamInfo[] = [
  {
    id: "MI",
    shortName: "MI",
    name: "Mumbai Indians",
    city: "Mumbai",
    color: "#004BA0",
    textColor: "#FFFFFF",
  },
  {
    id: "CSK",
    shortName: "CSK",
    name: "Chennai Super Kings",
    city: "Chennai",
    color: "#FFCB05",
    textColor: "#000000",
  },
  {
    id: "RCB",
    shortName: "RCB",
    name: "Royal Challengers Bengaluru",
    city: "Bengaluru",
    color: "#EC1C24",
    textColor: "#FFFFFF",
  },
  {
    id: "KKR",
    shortName: "KKR",
    name: "Kolkata Knight Riders",
    city: "Kolkata",
    color: "#3A225D",
    textColor: "#FFFFFF",
  },
  {
    id: "DC",
    shortName: "DC",
    name: "Delhi Capitals",
    city: "Delhi",
    color: "#0078BC",
    textColor: "#FFFFFF",
  },
  {
    id: "PBKS",
    shortName: "PBKS",
    name: "Punjab Kings",
    city: "Punjab",
    color: "#ED1B24",
    textColor: "#FFFFFF",
  },
  {
    id: "RR",
    shortName: "RR",
    name: "Rajasthan Royals",
    city: "Rajasthan",
    color: "#EA1A85",
    textColor: "#FFFFFF",
  },
  {
    id: "SRH",
    shortName: "SRH",
    name: "Sunrisers Hyderabad",
    city: "Hyderabad",
    color: "#FF822A",
    textColor: "#000000",
  },
  {
    id: "GT",
    shortName: "GT",
    name: "Gujarat Titans",
    city: "Gujarat",
    color: "#1A3A5C",
    textColor: "#FFFFFF",
  },
  {
    id: "LSG",
    shortName: "LSG",
    name: "Lucknow Super Giants",
    city: "Lucknow",
    color: "#A72056",
    textColor: "#FFFFFF",
  },
];

export const IPL_TEAM_MAP: Record<TeamId, IPLTeamInfo> = IPL_TEAMS.reduce(
  (acc, team) => {
    acc[team.id] = team;
    return acc;
  },
  {} as Record<TeamId, IPLTeamInfo>
);

export interface AuctionModeMeta {
  id: AuctionMode;
  title: string;
  shortTitle: string;
  badge?: string;
  badgeStyle?: "amber" | "gold" | "purple";
  subtitle: string;
  defaultPurseLakhs: number;
  icon: "calendar" | "trophy" | "award" | "sparkles";
}

export const AUCTION_MODES: AuctionModeMeta[] = [
  {
    id: "mini-2026",
    title: "IPL 2026 Mock Auction",
    shortTitle: "Mini 2026",
    badge: "🔥 Official List",
    badgeStyle: "amber",
    subtitle: "350 players • 42 sets • Real retentions • Dec 2025",
    defaultPurseLakhs: 12500, // 125 Cr total cap (remaining deducted by retentions)
    icon: "calendar",
  },
  {
    id: "legends-upgraded",
    title: "Legends Upgraded",
    shortTitle: "Legends Upgraded",
    badge: "⭐ NEW",
    badgeStyle: "gold",
    subtitle: "248 legends • 26 sets • Marquee to spinners",
    defaultPurseLakhs: 12000,
    icon: "trophy",
  },
  {
    id: "legends",
    title: "IPL Legends Auction",
    shortTitle: "Legends Auction",
    subtitle: "Top 100 batters & bowlers • IPL history 2008-2025",
    defaultPurseLakhs: 10000,
    icon: "award",
  },
  {
    id: "mega",
    title: "Mega Auction",
    shortTitle: "Mega Auction",
    subtitle: "All players in auction • ₹120 Cr purse • 230+ players",
    defaultPurseLakhs: 12000,
    icon: "sparkles",
  },
];

export const AUCTION_MODE_MAP: Record<AuctionMode, AuctionModeMeta> =
  AUCTION_MODES.reduce((acc, m) => {
    acc[m.id] = m;
    return acc;
  }, {} as Record<AuctionMode, AuctionModeMeta>);

export const BID_TIMER_OPTIONS = [5, 10, 15, 20, 25];

export function formatPriceLakhs(lakhs: number): string {
  const safe = Math.max(0, Math.round(lakhs));
  if (safe >= 100) {
    const cr = (safe / 100).toFixed(2);
    return `${cr} Cr`;
  }
  return `${safe} L`;
}

export function formatRupeePriceLakhs(lakhs: number): string {
  return `₹${formatPriceLakhs(lakhs)}`;
}

export function getBidIncrementLakhs(currentBidLakhs: number): number {
  if (currentBidLakhs < 100) return 5;
  if (currentBidLakhs < 200) return 10;
  if (currentBidLakhs < 500) return 20;
  return 25;
}

export function computeNextBid(params: {
  currentBidLakhs: number;
  hasHighestBidder: boolean;
  basePriceLakhs: number;
  categoryLimitLakhs: number | null;
}): {
  nextBidLakhs: number;
  incrementLakhs: number;
  canBid: boolean;
  willReachCap: boolean;
} {
  const {
    currentBidLakhs,
    hasHighestBidder,
    basePriceLakhs,
    categoryLimitLakhs,
  } = params;

  if (categoryLimitLakhs === null) {
    if (!hasHighestBidder) {
      return {
        nextBidLakhs: basePriceLakhs,
        incrementLakhs: 0,
        canBid: true,
        willReachCap: false,
      };
    }
    const rawIncrement = getBidIncrementLakhs(currentBidLakhs);
    return {
      nextBidLakhs: currentBidLakhs + rawIncrement,
      incrementLakhs: rawIncrement,
      canBid: true,
      willReachCap: false,
    };
  }

  if (hasHighestBidder && currentBidLakhs >= categoryLimitLakhs) {
    return {
      nextBidLakhs: currentBidLakhs,
      incrementLakhs: 0,
      canBid: false,
      willReachCap: true,
    };
  }

  if (!hasHighestBidder) {
    const opening = Math.min(basePriceLakhs, categoryLimitLakhs);
    return {
      nextBidLakhs: opening,
      incrementLakhs: 0,
      canBid: true,
      willReachCap: opening >= categoryLimitLakhs,
    };
  }

  const rawIncrement = getBidIncrementLakhs(currentBidLakhs);
  const clampedNext = Math.min(
    currentBidLakhs + rawIncrement,
    categoryLimitLakhs
  );
  const actualIncrement = clampedNext - currentBidLakhs;

  return {
    nextBidLakhs: clampedNext,
    incrementLakhs: actualIncrement,
    canBid: actualIncrement > 0,
    willReachCap: clampedNext >= categoryLimitLakhs,
  };
}
