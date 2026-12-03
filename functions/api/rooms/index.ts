import {
  createRoomState,
  generateUniqueCode,
  summarizeRoom,
  syncRoomClock,
} from "../../../src/lib/auction-logic";
import { AuctionMode, AuctionRoomState, CategoryBidLimits, RoomVisibility, TeamId } from "../../../src/types/auction";

interface D1Database {
  prepare(query: string): {
    bind(...values: unknown[]): {
      first<T = unknown>(): Promise<T | null>;
      all<T = unknown>(): Promise<{ results: T[] }>;
      run(): Promise<unknown>;
    };
    all<T = unknown>(): Promise<{ results: T[] }>;
  };
}

export interface Env {
  DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const { results } = await env.DB.prepare(
    "SELECT state FROM rooms WHERE visibility = 'public' AND status != 'completed' ORDER BY updated_at DESC LIMIT 50"
  ).all<{ state: string }>();

  const rooms = results
    .map((row) => {
      try {
        const parsed = JSON.parse(row.state) as AuctionRoomState;
        syncRoomClock(parsed, Date.now());
        if (parsed.status === "completed") return null;
        return summarizeRoom(parsed);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return Response.json(
    { rooms },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Edge-Runtime": "cloudflare-pages",
      },
    }
  );
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const hostName = String(body.hostName ?? "").trim();
    const teamId = body.teamId as TeamId;
    const visibility = (
      body.visibility === "private" ? "private" : "public"
    ) as RoomVisibility;
    const mode = (body.mode ?? "mini-2026") as AuctionMode;

    if (!hostName) {
      return Response.json({ error: "Please enter your name" }, { status: 400 });
    }
    if (!teamId) {
      return Response.json(
        { error: "Please choose an IPL team" },
        { status: 400 }
      );
    }

    // Generate unique code checking D1
    let code = generateUniqueCode(() => false);
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await env.DB.prepare(
        "SELECT code FROM rooms WHERE code = ?"
      )
        .bind(code)
        .first();
      if (!existing) break;
      code = generateUniqueCode(() => false);
    }

    const { room, hostId } = createRoomState({
      code,
      hostName,
      teamId,
      visibility,
      mode,
      categoryBidLimits: body.categoryBidLimits as Partial<CategoryBidLimits> | undefined,
      bidTimerSeconds: body.bidTimerSeconds as number | undefined,
    });

    await env.DB.prepare(
      "INSERT INTO rooms (code, state, visibility, status, updated_at) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(code, JSON.stringify(room), room.visibility, room.status, Date.now())
      .run();

    return Response.json(
      { room, participantId: hostId },
      {
        status: 201,
        headers: { "X-Edge-Runtime": "cloudflare-pages" },
      }
    );
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
};
