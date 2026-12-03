import {
  getAuctionPlayersForMode,
  getRetainedPlayersForMode,
} from "@/data/players";
import {
  AUCTION_MODE_MAP,
  computeNextBid,
  formatPriceLakhs,
  IPL_TEAM_MAP,
  IPL_TEAMS,
} from "@/lib/constants";
import {
  ActivityEntry,
  AuctionMode,
  AuctionRoomState,
  CategoryBidLimits,
  PublicRoomSummary,
  RoomVisibility,
  SoldPlayer,
  TeamId,
  TeamState,
} from "@/types/auction";

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

export function generateUniqueCode(exists: (code: string) => boolean): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return exists(code) ? generateUniqueCode(exists) : code;
}

export function sanitizeCategoryLimits(
  limits?: Partial<CategoryBidLimits>
): CategoryBidLimits {
  const clamp = (val: unknown): number | null => {
    if (val === null || val === undefined || val === "") return null;
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return null;
    return Math.max(30, Math.min(Math.round(num), 12000));
  };
  return {
    Batsman: clamp(limits?.Batsman),
    Bowler: clamp(limits?.Bowler),
    "All-Rounder": clamp(limits?.["All-Rounder"]),
    "Wicket-Keeper": clamp(limits?.["Wicket-Keeper"]),
  };
}

function buildInitialTeams(
  mode: AuctionMode,
  startingPurseLakhs: number
): Record<TeamId, TeamState> {
  const retainedMap = getRetainedPlayersForMode(mode);
  const result = {} as Record<TeamId, TeamState>;

  for (const team of IPL_TEAMS) {
    const retainedSquad = retainedMap[team.id] ?? [];
    const retainedSpent = retainedSquad.reduce(
      (sum, p) => sum + p.soldPriceLakhs,
      0
    );
    const remaining = Math.max(0, startingPurseLakhs - retainedSpent);
    result[team.id] = {
      teamId: team.id,
      ownerName: null,
      ownerId: null,
      startingPurseLakhs,
      remainingPurseLakhs: remaining,
      squad: retainedSquad,
    };
  }

  return result;
}

export function addActivity(
  room: AuctionRoomState,
  entry: Omit<ActivityEntry, "id" | "timestamp">,
  now = Date.now()
): void {
  room.activity.push({
    ...entry,
    id: uid("act"),
    timestamp: now,
  });
  if (room.activity.length > 300) {
    room.activity = room.activity.slice(-300);
  }
}

export function drawNextPlayer(room: AuctionRoomState, now = Date.now()): void {
  if (room.upcomingQueue.length === 0) {
    room.currentBid = null;
    room.status = "completed";
    addActivity(
      room,
      {
        type: "end",
        message: "All players completed! Auction has ended.",
      },
      now
    );
    return;
  }

  const activeSet = room.upcomingQueue[0].setCode;
  const candidateIndices: number[] = [];
  for (let i = 0; i < room.upcomingQueue.length; i++) {
    if (room.upcomingQueue[i].setCode === activeSet) {
      candidateIndices.push(i);
    } else {
      break;
    }
  }
  const chosenIndex =
    candidateIndices[Math.floor(Math.random() * candidateIndices.length)];
  const [player] = room.upcomingQueue.splice(chosenIndex, 1);

  const categoryLimitLakhs = room.categoryBidLimits[player.role] ?? null;
  const openingPrice =
    categoryLimitLakhs !== null
      ? Math.min(player.basePriceLakhs, categoryLimitLakhs)
      : player.basePriceLakhs;

  room.currentBid = {
    player,
    currentBidLakhs: openingPrice,
    highestBidderTeam: null,
    highestBidderName: null,
    bidCount: 0,
    secondsRemaining: room.bidTimerSeconds,
    turnEndsAt: now + room.bidTimerSeconds * 1000,
    capReached: false,
    categoryLimitLakhs,
  };
}

export function finalizeCurrentPlayer(
  room: AuctionRoomState,
  wonByCap: boolean,
  now = Date.now()
): void {
  const bid = room.currentBid;
  if (!bid) return;

  if (bid.highestBidderTeam) {
    const teamId = bid.highestBidderTeam;
    const team = room.teams[teamId];
    const soldPriceLakhs = bid.currentBidLakhs;

    const soldPlayer: SoldPlayer = {
      ...bid.player,
      soldTo: teamId,
      soldPriceLakhs,
      wonByCap,
    };

    team.remainingPurseLakhs = Math.max(
      0,
      team.remainingPurseLakhs - soldPriceLakhs
    );
    team.squad.push(soldPlayer);
    room.soldPlayers.push(soldPlayer);

    const teamInfo = IPL_TEAM_MAP[teamId];
    if (wonByCap && bid.categoryLimitLakhs !== null) {
      addActivity(
        room,
        {
          type: "cap_sold",
          teamId,
          amountLakhs: soldPriceLakhs,
          playerName: bid.player.name,
          playerRole: bid.player.role,
          message: `${bid.player.role} limit (${formatPriceLakhs(bid.categoryLimitLakhs)}) reached! ${teamInfo.city} automatically takes ${bid.player.name} for ${formatPriceLakhs(soldPriceLakhs)}`,
        },
        now
      );
    } else {
      addActivity(
        room,
        {
          type: "sold",
          teamId,
          amountLakhs: soldPriceLakhs,
          playerName: bid.player.name,
          playerRole: bid.player.role,
          message: `${bid.player.name} SOLD to ${teamInfo.city} for ${formatPriceLakhs(soldPriceLakhs)}`,
        },
        now
      );
    }

    room.lastSoldBanner = {
      player: soldPlayer,
      teamId,
      wonByCap,
      timestamp: now,
    };
  } else {
    room.unsoldPlayers.push(bid.player);
    addActivity(
      room,
      {
        type: "unsold",
        playerName: bid.player.name,
        playerRole: bid.player.role,
        message: `${bid.player.name} went UNSOLD`,
      },
      now
    );
  }

  drawNextPlayer(room, now);
}

/**
 * Advances expired timers based on wall-clock timestamps (`turnEndsAt`).
 * Returns `true` if the room state was structurally mutated (sold/unsold/completed)
 * and should be persisted to storage.
 */
export function syncRoomClock(
  room: AuctionRoomState,
  now = Date.now()
): boolean {
  if (room.status !== "live" || !room.currentBid) return false;
  let mutated = false;

  // Catch up at most 15 expired turns in case a room sat idle
  let safety = 0;
  while (
    room.status === "live" &&
    room.currentBid &&
    room.currentBid.turnEndsAt !== undefined &&
    now >= room.currentBid.turnEndsAt &&
    safety < 15
  ) {
    const expiredAt = room.currentBid.turnEndsAt;
    finalizeCurrentPlayer(room, false, expiredAt);
    mutated = true;
    safety += 1;
  }

  if (room.status === "live" && room.currentBid) {
    if (room.currentBid.turnEndsAt === undefined) {
      room.currentBid.turnEndsAt =
        now + room.currentBid.secondsRemaining * 1000;
      mutated = true;
    }
    room.currentBid.secondsRemaining = Math.max(
      0,
      Math.ceil((room.currentBid.turnEndsAt - now) / 1000)
    );
  }

  return mutated;
}

export function createRoomState(params: {
  code: string;
  hostName: string;
  teamId: TeamId;
  visibility: RoomVisibility;
  mode: AuctionMode;
  categoryBidLimits?: Partial<CategoryBidLimits>;
  bidTimerSeconds?: number;
}): { room: AuctionRoomState; hostId: string } {
  const now = Date.now();
  const hostId = uid("host");
  const cleanName = params.hostName.trim().slice(0, 20) || "Host";
  const modeMeta =
    AUCTION_MODE_MAP[params.mode] ?? AUCTION_MODE_MAP["mini-2026"];
  const startingPurseLakhs = modeMeta.defaultPurseLakhs;
  const limits = sanitizeCategoryLimits(params.categoryBidLimits);
  const timerSeconds = [5, 10, 15, 20, 25].includes(
    Number(params.bidTimerSeconds)
  )
    ? Number(params.bidTimerSeconds)
    : 10;

  const teams = buildInitialTeams(params.mode, startingPurseLakhs);
  teams[params.teamId].ownerId = hostId;
  teams[params.teamId].ownerName = cleanName;

  const room: AuctionRoomState = {
    code: params.code,
    hostId,
    hostName: cleanName,
    visibility: params.visibility,
    mode: params.mode,
    status: "waiting",
    createdAt: now,
    bidTimerSeconds: timerSeconds,
    startingPurseLakhs,
    categoryBidLimits: limits,
    participants: [
      {
        participantId: hostId,
        name: cleanName,
        teamId: params.teamId,
        isHost: true,
        joinedAt: now,
        lastSeenAt: now,
      },
    ],
    teams,
    upcomingQueue: getAuctionPlayersForMode(params.mode),
    currentBid: null,
    soldPlayers: [],
    unsoldPlayers: [],
    activity: [],
    lastSoldBanner: null,
  };

  addActivity(
    room,
    {
      type: "join",
      actorName: cleanName,
      message: `${cleanName} joined`,
    },
    now
  );
  addActivity(
    room,
    {
      type: "team",
      actorName: cleanName,
      teamId: params.teamId,
      message: `${cleanName} selected ${IPL_TEAM_MAP[params.teamId].city}`,
    },
    now
  );

  return { room, hostId };
}

export function summarizeRoom(room: AuctionRoomState): PublicRoomSummary {
  const takenTeams = (Object.keys(room.teams) as TeamId[]).filter(
    (id) => room.teams[id].ownerId !== null
  );
  return {
    code: room.code,
    mode: room.mode,
    status: room.status,
    visibility: room.visibility,
    takenTeams,
    teamCount: takenTeams.length,
    participantCount: room.participants.length,
    createdAt: room.createdAt,
    categoryBidLimits: room.categoryBidLimits,
  };
}

export function applyJoinRoom(
  room: AuctionRoomState,
  params: { name: string; participantId?: string; preferredTeam?: TeamId }
): { ok: true; participantId: string } | { ok: false; error: string } {
  const cleanName = params.name.trim().slice(0, 20);
  if (!cleanName) {
    return { ok: false, error: "Please enter your name." };
  }

  if (params.participantId) {
    const existing = room.participants.find(
      (p) => p.participantId === params.participantId
    );
    if (existing) {
      existing.name = cleanName;
      existing.lastSeenAt = Date.now();
      if (existing.teamId) {
        room.teams[existing.teamId].ownerName = cleanName;
      }
      return { ok: true, participantId: existing.participantId };
    }
  }

  const participantId = uid("user");
  let assignedTeam: TeamId | null = null;
  if (
    params.preferredTeam &&
    room.teams[params.preferredTeam] &&
    room.teams[params.preferredTeam].ownerId === null
  ) {
    assignedTeam = params.preferredTeam;
    room.teams[assignedTeam].ownerId = participantId;
    room.teams[assignedTeam].ownerName = cleanName;
  }

  room.participants.push({
    participantId,
    name: cleanName,
    teamId: assignedTeam,
    isHost: false,
    joinedAt: Date.now(),
    lastSeenAt: Date.now(),
  });

  addActivity(room, {
    type: "join",
    actorName: cleanName,
    message: `${cleanName} joined the room`,
  });

  if (assignedTeam) {
    addActivity(room, {
      type: "team",
      actorName: cleanName,
      teamId: assignedTeam,
      message: `${cleanName} selected ${IPL_TEAM_MAP[assignedTeam].city}`,
    });
  }

  return { ok: true, participantId };
}

export function applySelectTeam(
  room: AuctionRoomState,
  params: { participantId: string; teamId: TeamId }
): { ok: true } | { ok: false; error: string } {
  if (room.status !== "waiting") {
    return { ok: false, error: "Teams cannot be changed after auction starts" };
  }
  const participant = room.participants.find(
    (p) => p.participantId === params.participantId
  );
  if (!participant) return { ok: false, error: "Participant not in room" };

  const targetTeam = room.teams[params.teamId];
  if (!targetTeam) return { ok: false, error: "Invalid team" };
  if (targetTeam.ownerId && targetTeam.ownerId !== participant.participantId) {
    return { ok: false, error: "That team is already taken" };
  }

  if (participant.teamId && participant.teamId !== params.teamId) {
    const prev = room.teams[participant.teamId];
    prev.ownerId = null;
    prev.ownerName = null;
  }

  participant.teamId = params.teamId;
  targetTeam.ownerId = participant.participantId;
  targetTeam.ownerName = participant.name;

  addActivity(room, {
    type: "team",
    actorName: participant.name,
    teamId: params.teamId,
    message: `${participant.name} selected ${IPL_TEAM_MAP[params.teamId].city}`,
  });

  return { ok: true };
}

export function applyUpdateSettings(
  room: AuctionRoomState,
  params: {
    participantId: string;
    bidTimerSeconds?: number;
    startingPurseLakhs?: number;
    categoryBidLimits?: Partial<CategoryBidLimits>;
  }
): { ok: true } | { ok: false; error: string; status?: number } {
  if (room.hostId !== params.participantId) {
    return {
      ok: false,
      error: "Only the room host/admin can change settings",
      status: 403,
    };
  }

  if (params.bidTimerSeconds !== undefined) {
    const t = Number(params.bidTimerSeconds);
    if ([5, 10, 15, 20, 25].includes(t)) {
      room.bidTimerSeconds = t;
      if (room.currentBid && room.currentBid.secondsRemaining > t) {
        room.currentBid.secondsRemaining = t;
        room.currentBid.turnEndsAt = Date.now() + t * 1000;
      }
    }
  }

  if (room.status === "waiting") {
    if (params.categoryBidLimits) {
      room.categoryBidLimits = sanitizeCategoryLimits({
        ...room.categoryBidLimits,
        ...params.categoryBidLimits,
      });
    }

    if (params.startingPurseLakhs !== undefined) {
      const purse = Number(params.startingPurseLakhs);
      if (Number.isFinite(purse) && purse >= 1000 && purse <= 50000) {
        room.startingPurseLakhs = Math.round(purse);
        for (const teamId of Object.keys(room.teams) as TeamId[]) {
          const team = room.teams[teamId];
          const spent = team.squad.reduce((s, p) => s + p.soldPriceLakhs, 0);
          team.startingPurseLakhs = room.startingPurseLakhs;
          team.remainingPurseLakhs = Math.max(
            0,
            room.startingPurseLakhs - spent
          );
        }
      }
    }
  }

  addActivity(room, {
    type: "settings",
    message: `${room.hostName} updated room settings`,
  });

  return { ok: true };
}

export function applyStartAuction(
  room: AuctionRoomState,
  participantId: string
): { ok: true } | { ok: false; error: string } {
  if (room.hostId !== participantId) {
    return { ok: false, error: "Only the room host can start the auction" };
  }
  if (room.status !== "waiting") {
    return { ok: false, error: "Auction already started" };
  }
  room.status = "live";
  addActivity(room, { type: "start", message: "Auction has started!" });
  drawNextPlayer(room, Date.now());
  return { ok: true };
}

export function applyTogglePause(
  room: AuctionRoomState,
  participantId: string
): { ok: true } | { ok: false; error: string } {
  if (room.hostId !== participantId) {
    return { ok: false, error: "Only the room host can pause or resume" };
  }
  const now = Date.now();
  if (room.status === "live") {
    if (room.currentBid?.turnEndsAt) {
      room.currentBid.secondsRemaining = Math.max(
        1,
        Math.ceil((room.currentBid.turnEndsAt - now) / 1000)
      );
      room.currentBid.turnEndsAt = undefined;
    }
    room.status = "paused";
    addActivity(room, { type: "pause", message: "Auction paused by host" }, now);
  } else if (room.status === "paused") {
    room.status = "live";
    if (room.currentBid) {
      room.currentBid.turnEndsAt =
        now + Math.max(1, room.currentBid.secondsRemaining) * 1000;
    }
    addActivity(room, { type: "resume", message: "Auction resumed by host" }, now);
  } else {
    return { ok: false, error: "Auction is not active" };
  }
  return { ok: true };
}

export function applyEndAuction(
  room: AuctionRoomState,
  participantId: string
): { ok: true } | { ok: false; error: string } {
  if (room.hostId !== participantId) {
    return { ok: false, error: "Only the room host can end the auction" };
  }
  if (room.status === "completed") return { ok: true };
  room.status = "completed";
  room.currentBid = null;
  addActivity(room, { type: "end", message: "Auction ended by host." });
  return { ok: true };
}

export function applyPlaceBid(
  room: AuctionRoomState,
  participantId: string
): { ok: true; wonByCap: boolean } | { ok: false; error: string } {
  const now = Date.now();
  syncRoomClock(room, now);

  if (room.status !== "live" || !room.currentBid) {
    return { ok: false, error: "Auction is not currently accepting bids" };
  }

  const participant = room.participants.find(
    (p) => p.participantId === participantId
  );
  if (!participant || !participant.teamId) {
    return { ok: false, error: "You must select an IPL team to bid" };
  }

  const bid = room.currentBid;
  const teamId = participant.teamId;
  const team = room.teams[teamId];

  if (
    bid.categoryLimitLakhs !== null &&
    (bid.capReached ||
      (bid.highestBidderTeam !== null &&
        bid.currentBidLakhs >= bid.categoryLimitLakhs))
  ) {
    return {
      ok: false,
      error: `Category bid limit (${formatPriceLakhs(bid.categoryLimitLakhs)}) already reached!`,
    };
  }

  if (bid.highestBidderTeam === teamId) {
    return { ok: false, error: "You already hold the highest bid!" };
  }

  const nextCalc = computeNextBid({
    currentBidLakhs: bid.currentBidLakhs,
    hasHighestBidder: bid.highestBidderTeam !== null,
    basePriceLakhs: bid.player.basePriceLakhs,
    categoryLimitLakhs: bid.categoryLimitLakhs,
  });

  if (!nextCalc.canBid) {
    return {
      ok: false,
      error:
        bid.categoryLimitLakhs !== null
          ? `Category bid limit (${formatPriceLakhs(bid.categoryLimitLakhs)}) reached!`
          : "Cannot place bid",
    };
  }

  if (team.remainingPurseLakhs < nextCalc.nextBidLakhs) {
    return {
      ok: false,
      error: `Insufficient purse (${formatPriceLakhs(team.remainingPurseLakhs)} left)`,
    };
  }

  bid.currentBidLakhs = nextCalc.nextBidLakhs;
  bid.highestBidderTeam = teamId;
  bid.highestBidderName = participant.name;
  bid.bidCount += 1;

  addActivity(
    room,
    {
      type: "bid",
      actorName: participant.name,
      teamId,
      amountLakhs: nextCalc.nextBidLakhs,
      playerName: bid.player.name,
      playerRole: bid.player.role,
      message: `${IPL_TEAM_MAP[teamId].city} bid ${formatPriceLakhs(nextCalc.nextBidLakhs)} for ${bid.player.name}`,
    },
    now
  );

  let wonByCap = false;
  if (
    bid.categoryLimitLakhs !== null &&
    nextCalc.nextBidLakhs >= bid.categoryLimitLakhs
  ) {
    bid.capReached = true;
    wonByCap = true;
    finalizeCurrentPlayer(room, true, now);
  } else {
    bid.secondsRemaining = room.bidTimerSeconds;
    bid.turnEndsAt = now + room.bidTimerSeconds * 1000;
  }

  return { ok: true, wonByCap };
}

export function applyPostChat(
  room: AuctionRoomState,
  participantId: string,
  message: string
): { ok: true } | { ok: false; error: string } {
  const participant = room.participants.find(
    (p) => p.participantId === participantId
  );
  if (!participant) return { ok: false, error: "Participant not found" };

  const clean = message.trim().slice(0, 300);
  if (!clean) return { ok: false, error: "Empty message" };

  addActivity(room, {
    type: "chat",
    actorName: participant.name,
    teamId: participant.teamId ?? undefined,
    message: clean,
  });

  return { ok: true };
}
