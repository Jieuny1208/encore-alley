import { createHash, timingSafeEqual } from "node:crypto";
import { listInquiries } from "@/lib/inquiry";
import { listUserEvents, removeUserEvent, setApproved } from "@/lib/userEvents";

export const dynamic = "force-dynamic";

// 암호는 주소가 아니라 요청 본문으로만 받는다. 틀린 시도는 서버 한 대당 1분에 10번까지.
const g = globalThis as unknown as { __inboxTries?: number[] };
const sha = (v: string) => createHash("sha256").update(v).digest();

export async function POST(req: Request) {
  const admin = process.env.INQUIRY_ADMIN_KEY;
  if (!admin) return Response.json({ error: "문의함 암호가 설정되지 않았습니다." }, { status: 503 });
  const now = Date.now();
  const tries = (g.__inboxTries ?? []).filter((t) => now - t < 60_000);
  if (tries.length >= 10) return Response.json({ error: "시도가 너무 많습니다. 1분 뒤에 다시 해 주세요." }, { status: 429 });
  let key = "";
  let publish: { id: string; on: boolean } | null = null;
  let remove: string | null = null;
  try {
    const b = (await req.json()) as { key?: unknown; publish?: { id?: unknown; on?: unknown }; removeEvent?: unknown };
    if (typeof b.removeEvent === "string") remove = b.removeEvent;
    if (typeof b.key === "string") key = b.key;
    if (b.publish && typeof b.publish.id === "string") publish = { id: b.publish.id, on: b.publish.on === true };
  } catch {
    /* 본문이 없으면 빈 암호로 본다 */
  }
  if (!timingSafeEqual(sha(key), sha(admin))) {
    g.__inboxTries = [...tries, now];
    return Response.json({ error: "암호가 맞지 않습니다." }, { status: 401 });
  }
  try {
    if (remove) await removeUserEvent(remove);
    if (publish) await setApproved(publish.id, publish.on); // 등록 신청한 행사를 게시하거나 내린다
    return Response.json({ items: await listInquiries(), events: await listUserEvents() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "문의를 불러오지 못했습니다." }, { status: 500 });
  }
}
