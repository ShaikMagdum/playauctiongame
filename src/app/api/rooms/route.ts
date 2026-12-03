import { NextRequest, NextResponse } from "next/server";
import { createRoom, listPublicRooms } from "@/lib/auction-engine";
import { AuctionMode, RoomVisibility, TeamId } from "@/types/auction";

export const dynamic = "force-dynamic";

export async function GET() {
  const rooms = listPublicRooms();
  return NextResponse.json({ rooms });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const hostName = String(body.hostName ?? "").trim();
    const teamId = body.teamId as TeamId;
    const visibility = (body.visibility === "private"
      ? "private"
      : "public") as RoomVisibility;
    const mode = (body.mode ?? "mini-2026") as AuctionMode;

    if (!hostName) {
      return NextResponse.json(
        { error: "Please enter your name" },
        { status: 400 }
      );
    }

    if (!teamId) {
      return NextResponse.json(
        { error: "Please choose an IPL team" },
        { status: 400 }
      );
    }

    const { room, hostId } = createRoom({
      hostName,
      teamId,
      visibility,
      mode,
      categoryBidLimits: body.categoryBidLimits,
      bidTimerSeconds: body.bidTimerSeconds,
    });

    return NextResponse.json({ room, participantId: hostId }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
