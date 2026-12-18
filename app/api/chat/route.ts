// 안내 도우미. ANTHROPIC_API_KEY 가 있으면 Claude 가 답하고, 없거나 실패하면 정해진 답을 준다.
import Anthropic from "@anthropic-ai/sdk";
import type { NextRequest } from "next/server";
import { FACTS, alleyFacts, cannedAnswer } from "@/lib/chatFacts";
import { ALLEYS, alleyId } from "@/lib/seed";
import { readState } from "@/lib/store";
import { audienceView } from "@/lib/views";

export const dynamic = "force-dynamic";

const MODEL = process.env.CHAT_MODEL || "claude-opus-5-5";
const g = globalThis as unknown as { __chatHits?: Map<string, number[]> };
const hits = (g.__chatHits ??= new Map());
const PER_MIN = 8;

type Turn = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  let turns: Turn[] = [];
  let alley = "";
  try {
    const b = (await req.json()) as { messages?: unknown; alley?: unknown };
    alley = alleyId(typeof b.alley === "string" ? b.alley : null);
    if (Array.isArray(b.messages))
      turns = b.messages
        .filter((m): m is Turn => !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim().length > 0)
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 500) }));
  } catch {
    return Response.json({ error: "요청을 읽지 못했어요." }, { status: 400 });
  }
  while (turns.length && turns[0].role !== "user") turns.shift();
  const last = turns[turns.length - 1];
  if (!last || last.role !== "user") return Response.json({ error: "질문을 적어 주세요." }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t: number) => now - t < 60000);
  if (recent.length >= PER_MIN) return Response.json({ error: "질문이 너무 잦아요. 잠시 뒤에 다시 물어봐 주세요." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const canned = () => Response.json({ answer: cannedAnswer(last.content), ai: false });
  if (!process.env.ANTHROPIC_API_KEY) return canned();

  let live = "";
  try {
    const v = audienceView(await readState(alley, null), "");
    const a = ALLEYS[alley];
    live = `\n[지금 보고 있는 골목] ${a.district} ${a.name}. 상태: ${v.closed ? `오늘 밤 영업 종료(가게 ${v.gauge.litCount}곳이 열었고 지금은 예약을 받지 않음)` : v.phase === "confirmed" ? `확정, 가게 ${v.gauge.litCount}곳 영업` : v.phase === "failed" ? "이번에는 열리지 않음" : `예약 받는 중, 확정까지 ${v.gauge.need}팀 더 필요`}. 일정(가상): ${v.event.venue} ${v.event.title}, ${v.event.endsAt} 종료, 가게 영업 ${v.event.openHours}.`;
  } catch {}

  const system = `너는 「앙코르 골목」 웹사이트의 안내 도우미다. 방문자(관객, 점주, 자치구 담당자, 해커톤 심사위원)의 질문에 한국어 존댓말로 짧게(보통 2~4문장) 답한다.
아래 [사실]에 있는 내용만으로 답한다. 거기에 없는 수치·제휴·일정은 지어내지 말고 "아직 정해지지 않았습니다" 또는 "문의(/inquiry)에 남겨 주세요"라고 답한다. 가정·계획가·가설이라고 적힌 값은 그렇게 밝힌다. 이 서비스와 상관없는 요청은 정중히 사양한다. 마크다운 기호 없이 평문으로 쓴다. 관련 화면이 있으면 경로(/audience 등)를 알려 준다.

[사실]
${FACTS}

[골목]
${alleyFacts()}${live}`;

  try {
    const client = new Anthropic();
    const res = await client.beta.messages.create(
      {
        model: MODEL,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system,
        messages: turns,
      },
      { timeout: 25000, maxRetries: 1 },
    );
    if (res.stop_reason === "refusal") return canned();
    // 모델 출력에 드물게 섞이는 내부 표식(antml:… 꼴)은 화면에 내보내지 않는다
    const text = res.content
      .flatMap((c) => (c.type === "text" ? [c.text] : []))
      .join("")
      .replace(/<\/?antml:[^>\n]*>/g, "")
      .replace(/(^|\s)antml:[A-Za-z_]+/g, "$1")
      .trim();
    return text ? Response.json({ answer: text, ai: true }) : canned();
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) console.error("chat: rate limited");
    else if (e instanceof Anthropic.APIError) console.error("chat: api error", e.status);
    else console.error("chat: failed");
    return canned();
  }
}
