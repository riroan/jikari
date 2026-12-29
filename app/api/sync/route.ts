import { syncItems } from "@/lib/db/synced-items";
import { jsonResponse } from "@/lib/gzip-response";
import { isSyncRow, MAX_ROWS } from "@/lib/sync-merge";

export const dynamic = "force-dynamic";

/** 기기 기록 맞추기: 바뀐 항목을 받고, 그 기기가 못 받은 항목을 돌려준다 (lib/device-sync.ts). */
export async function POST(req: Request) {
  let body: { since?: unknown; rows?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const since = Number(body?.since);
  if (!Number.isSafeInteger(since) || since < 0 || !Array.isArray(body.rows) || body.rows.length > MAX_ROWS || !body.rows.every(isSyncRow))
    return Response.json({ error: "invalid body" }, { status: 400 });
  try {
    return jsonResponse(req, JSON.stringify(await syncItems(since, body.rows)));
  } catch (e) {
    // 테이블이 아직 없거나(마이그레이션 전) DB가 잠깐 안 될 때 — 기기에는 그대로 남아 있으니 나중에 다시 보낸다
    console.error("[sync]", e);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
