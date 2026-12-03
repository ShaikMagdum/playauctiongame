import {
  applyEndAuction,
  applyJoinRoom,
  applyPlaceBid,
  applyPostChat,
  applySelectTeam,
  applyStartAuction,
  applyTogglePause,
  applyUpdateSettings,
  syncRoomClock,
} from "../../../../src/lib/auction-logic";
import { AuctionRoomState, CategoryBidLimits, TeamId } from "../../../../src/types/auction";
import type { Env } from "../index";

export const onRequestPost: PagesFunction<Env> = async ({
  request,
  params,
  env,
}) => {
  try {
    const code = String(params.code ?? "").toUpperCase();
    const row = await env.DB.prepare("SELECT state FROM rooms WHERE code = ?")
      .bind(code)
      .first<{ state: string }>();

    if (!row) {
      return Response.json({ error: "Room not found" }, { status: 404 });
    }

    const room = JSON.parse(row.state) as AuctionRoomState;
    syncRoomClock(room, Date.now());

    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    let extra: Record<string, unknown> = {};

    switch (action) {
      case "join": {
        const res = applyJoinRoom(room, {
          name: String(body.name ?? ""),
          participantId: body.participantId as string | undefined,
          preferredTeam: body.preferredTeam as TeamId | undefined,
        });
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        extra = { participantId: res.participantId };
        break;
      }

      case "selectTeam": {
        const res = applySelectTeam(room, {
          participantId: String(body.participantId ?? ""),
          teamId: body.teamId as TeamId,
        });
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        break;
      }

      case "updateSettings": {
        const res = applyUpdateSettings(room, {
          participantId: String(body.participantId ?? ""),
          bidTimerSeconds: body.bidTimerSeconds as number | undefined,
          startingPurseLakhs: body.startingPurseLakhs as number | undefined,
          categoryBidLimits: body.categoryBidLimits as
            | Partial<CategoryBidLimits>
            | undefined,
        });
        if (!res.ok) {
          return Response.json(
            { error: res.error },
            { status: res.status ?? 400 }
          );
        }
        break;
      }

      case "start": {
        const res = applyStartAuction(room, String(body.participantId ?? ""));
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        break;
      }

      case "pauseToggle": {
        const res = applyTogglePause(room, String(body.participantId ?? ""));
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        break;
      }

      case "end": {
        const res = applyEndAuction(room, String(body.participantId ?? ""));
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        break;
      }

      case "bid": {
        const res = applyPlaceBid(room, String(body.participantId ?? ""));
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        extra = { wonByCap: res.wonByCap };
        break;
      }

      case "chat": {
        const res = applyPostChat(
          room,
          String(body.participantId ?? ""),
          String(body.message ?? "")
        );
        if (!res.ok) {
          return Response.json({ error: res.error }, { status: 400 });
        }
        break;
      }

      default:
        return Response.json({ error: "Unknown action" }, { status: 400 });
    }

    await env.DB.prepare(
      "UPDATE rooms SET state = ?, status = ?, updated_at = ? WHERE code = ?"
    )
      .bind(JSON.stringify(room), room.status, Date.now(), code)
      .run();

    return Response.json(
      { room, ...extra },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Edge-Runtime": "cloudflare-pages",
        },
      }
    );
  } catch {
    return Response.json({ error: "Invalid action payload" }, { status: 400 });
  }
};
