import { syncRoomClock } from "../../../../src/lib/auction-logic";
import { AuctionRoomState } from "../../../../src/types/auction";
import type { Env } from "../index";

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const code = String(params.code ?? "").toUpperCase();
  const row = await env.DB.prepare("SELECT state FROM rooms WHERE code = ?")
    .bind(code)
    .first<{ state: string }>();

  if (!row) {
    return Response.json({ error: "Room not found" }, { status: 404 });
  }

  const room = JSON.parse(row.state) as AuctionRoomState;
  const mutated = syncRoomClock(room, Date.now());
  if (mutated) {
    await env.DB.prepare(
      "UPDATE rooms SET state = ?, status = ?, updated_at = ? WHERE code = ?"
    )
      .bind(JSON.stringify(room), room.status, Date.now(), code)
      .run();
  }

  return Response.json(
    { room },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Edge-Runtime": "cloudflare-pages",
      },
    }
  );
};
