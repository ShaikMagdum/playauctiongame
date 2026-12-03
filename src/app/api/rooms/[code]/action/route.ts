import { NextRequest, NextResponse } from "next/server";
import {
  endAuction,
  joinRoom,
  placeBid,
  postChatMessage,
  selectTeam,
  startAuction,
  togglePauseAuction,
  updateRoomSettings,
} from "@/lib/auction-engine";
import { TeamId } from "@/types/auction";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = await req.json();
    const action = body.action as string;

    switch (action) {
      case "join": {
        const res = joinRoom({
          code,
          name: String(body.name ?? ""),
          participantId: body.participantId,
          preferredTeam: body.preferredTeam as TeamId | undefined,
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({
          room: res.room,
          participantId: res.participantId,
        });
      }

      case "selectTeam": {
        const res = selectTeam({
          code,
          participantId: String(body.participantId ?? ""),
          teamId: body.teamId as TeamId,
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({ room: res.room });
      }

      case "updateSettings": {
        const res = updateRoomSettings({
          code,
          participantId: String(body.participantId ?? ""),
          bidTimerSeconds: body.bidTimerSeconds,
          startingPurseLakhs: body.startingPurseLakhs,
          categoryBidLimits: body.categoryBidLimits,
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 403 });
        }
        return NextResponse.json({ room: res.room });
      }

      case "start": {
        const res = startAuction({
          code,
          participantId: String(body.participantId ?? ""),
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({ room: res.room });
      }

      case "pauseToggle": {
        const res = togglePauseAuction({
          code,
          participantId: String(body.participantId ?? ""),
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({ room: res.room });
      }

      case "end": {
        const res = endAuction({
          code,
          participantId: String(body.participantId ?? ""),
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({ room: res.room });
      }

      case "bid": {
        const res = placeBid({
          code,
          participantId: String(body.participantId ?? ""),
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({
          room: res.room,
          wonByCap: res.wonByCap,
        });
      }

      case "chat": {
        const res = postChatMessage({
          code,
          participantId: String(body.participantId ?? ""),
          message: String(body.message ?? ""),
        });
        if (!res.ok) {
          return NextResponse.json({ error: res.error }, { status: 400 });
        }
        return NextResponse.json({ room: res.room });
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid action payload" },
      { status: 400 }
    );
  }
}
