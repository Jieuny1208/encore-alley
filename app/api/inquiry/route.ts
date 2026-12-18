import { addInquiry, inquiryCounts, JOIN, KINDS, WHO } from "@/lib/inquiry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await inquiryCounts());
  } catch {
    return Response.json({ total: 0, byKind: [] });
  }
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "요청 형식이 올바르지 않아요." }, { status: 400 });
  }
  const kind = b.kind === JOIN ? JOIN : KINDS.find((k) => k === b.kind);
  const who = WHO.find((k) => k === b.who);
  const text = typeof b.text === "string" ? b.text.trim() : "";
  const contact = typeof b.contact === "string" ? b.contact.trim().slice(0, 100) : "";
  if (!kind || !who) return Response.json({ error: "구분을 골라 주세요." }, { status: 400 });
  if (kind === JOIN && contact.length < 5) return Response.json({ error: "연락받을 연락처를 적어 주세요." }, { status: 400 });
  if (text.length < 5) return Response.json({ error: "내용을 다섯 글자 이상 적어 주세요." }, { status: 400 });
  if (text.length > 1000) return Response.json({ error: "내용은 1,000자까지 적을 수 있어요." }, { status: 400 });
  try {
    await addInquiry({ kind, who, text, ...(contact ? { contact } : {}) });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "저장하지 못했어요. 잠시 뒤 다시 보내 주세요." }, { status: 500 });
  }
}
