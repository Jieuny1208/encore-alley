import { ALLEYS } from "@/lib/seed";
import { addUserEvent, EVENT_KINDS } from "@/lib/userEvents";

export const dynamic = "force-dynamic";
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** 팝업·소규모 공연 등록 신청. 바로 게시하지 않고 운영자 확인을 기다린다 */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "요청 형식이 올바르지 않아요." }, { status: 400 });
  }
  const alley = str(b.alley, 30);
  const kind = EVENT_KINDS.find((k) => k === b.kind);
  const title = str(b.title, 60);
  const place = str(b.place, 60);
  const date = str(b.date, 10);
  const time = str(b.time, 40);
  const contact = str(b.contact, 100);
  const link = str(b.link, 200);
  if (!ALLEYS[alley]) return Response.json({ error: "골목을 골라 주세요." }, { status: 400 });
  if (!kind) return Response.json({ error: "행사 종류를 골라 주세요." }, { status: 400 });
  if (title.length < 2) return Response.json({ error: "행사 이름을 적어 주세요." }, { status: 400 });
  if (place.length < 2) return Response.json({ error: "장소를 적어 주세요." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Response.json({ error: "날짜를 골라 주세요." }, { status: 400 });
  if (time.length < 2) return Response.json({ error: "시간을 적어 주세요." }, { status: 400 });
  if (contact.length < 5) return Response.json({ error: "확인 연락을 받을 연락처를 적어 주세요." }, { status: 400 });
  if (link && !/^https:\/\//.test(link)) return Response.json({ error: "링크는 https:// 로 시작해야 해요." }, { status: 400 });
  try {
    await addUserEvent({ alley, kind, title, place, date, time, contact, ...(link ? { link } : {}) });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "저장하지 못했어요. 잠시 뒤 다시 보내 주세요." }, { status: 500 });
  }
}
