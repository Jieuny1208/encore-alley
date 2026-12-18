// 서울시 문화행사 정보(OA-15486). 오늘 열리는 실제 행사 가운데 각 골목 가까이에서 열리는 것을 고른다.
// 예약·약정에 쓰는 일정은 시연용 가상 자료이고, 여기서 주는 행사는 실제 자료다.
import { ALLEYS } from "@/lib/seed";
import { approvedOn } from "@/lib/userEvents";

export const dynamic = "force-dynamic";

const KEY = process.env.SEOUL_API_KEY;
const RADIUS = 1500; // m
const PER_ALLEY = 6;
// 공연·축제를 전시·교육보다 먼저 보여 준다
const RANK = ["콘서트", "클래식", "뮤지컬/오페라", "연극", "무용", "국악", "독주/독창회", "축제", "영화", "기타"];

export type NearEvent = { title: string; kind: string; place: string; time: string; link: string | null; free: boolean; lat: number; lng: number; dist: number; user?: boolean };
type Row = Record<string, string>;
const g = globalThis as unknown as { __events?: { at: number; day: string; data: Loaded } };

const today = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // 한국 시각 날짜
const meters = (aLat: number, aLng: number, bLat: number, bLng: number) => Math.hypot((aLat - bLat) * 111000, (aLng - bLng) * 88000);
const rank = (kind: string) => {
  const i = RANK.findIndex((k) => kind.startsWith(k));
  return i < 0 ? RANK.length : i;
};
const safeLink = (v: string | undefined) => (v && /^https:\/\//.test(v) ? v : null);

async function page(from: number, to: number): Promise<Row[]> {
  const r = await fetch(`http://openapi.seoul.go.kr:8088/${KEY}/json/culturalEventInfo/${from}/${to}/`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const j = (await r.json()) as { culturalEventInfo?: { row?: Row[] } };
  return j.culturalEventInfo?.row ?? [];
}

type Loaded = { byAlley: Record<string, NearEvent[]>; totals: Record<string, { all: number; show: number }> };
async function load(day: string): Promise<Loaded> {
  // 최근 등록 순으로 2,000건이면 오늘 진행 중인 행사가 거의 다 들어온다
  const rows = (await Promise.all([page(1, 1000), page(1001, 2000)])).flat();
  const seen = new Set<string>();
  const live = rows.flatMap((r) => {
    if (!(r.STRTDATE?.slice(0, 10) <= day && day <= r.END_DATE?.slice(0, 10))) return [];
    let lat = Number(r.LAT);
    let lng = Number(r.LOT);
    if (lat > 90) [lat, lng] = [lng, lat]; // 위도·경도가 바뀌어 들어오는 행이 있다
    if (!(lat > 37 && lat < 38 && lng > 126 && lng < 128)) return [];
    if (/전역|온라인/.test(r.PLACE ?? "")) return [];
    const id = r.TITLE + "|" + r.PLACE;
    if (seen.has(id)) return [];
    seen.add(id);
    return [{ title: (r.TITLE ?? "").trim(), kind: r.CODENAME ?? "", place: (r.PLACE ?? "").trim(), time: (r.PRO_TIME ?? "").trim(), link: safeLink(r.HMPG_ADDR) ?? safeLink(r.ORG_LINK), free: r.IS_FREE === "무료", lat, lng }];
  });
  const out: Record<string, NearEvent[]> = {};
  const totals: Record<string, { all: number; show: number }> = {};
  for (const [id, a] of Object.entries(ALLEYS)) {
    const near = live
      .map((e) => ({ ...e, dist: Math.round(meters(a.lat, a.lng, e.lat, e.lng)) }))
      .filter((e) => e.dist <= RADIUS)
      .sort((x, y) => rank(x.kind) - rank(y.kind) || x.dist - y.dist);
    out[id] = near.slice(0, PER_ALLEY);
    totals[id] = { all: near.length, show: near.filter((e) => rank(e.kind) < RANK.length - 1).length };
  }
  return { byAlley: out, totals };
}

export async function GET() {
  const day = today();
  if (!KEY) return Response.json({ day, byAlley: {}, totals: {}, ok: false, reason: "nokey" });
  try {
    if (!g.__events || g.__events.day !== day || Date.now() - g.__events.at > 30 * 60 * 1000) {
      g.__events = { at: Date.now(), day, data: await load(day) };
    }
    // 주최자가 직접 등록하고 운영자가 게시한 행사(팝업·소규모 공연)를 앞에 붙인다
    const mine = await approvedOn(day).catch(() => []);
    const byAlley = { ...g.__events.data.byAlley };
    const totals = { ...g.__events.data.totals };
    for (const e of mine) {
      const a = ALLEYS[e.alley];
      if (!a) continue;
      byAlley[e.alley] = [{ title: e.title, kind: e.kind, place: e.place, time: e.time, link: e.link ?? null, free: false, lat: a.lat, lng: a.lng, dist: 0, user: true }, ...(byAlley[e.alley] ?? [])];
      totals[e.alley] = { all: (totals[e.alley]?.all ?? 0) + 1, show: (totals[e.alley]?.show ?? 0) + 1 };
    }
    return Response.json({ day, byAlley, totals, ok: true }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return Response.json({ day, byAlley: g.__events?.data.byAlley ?? {}, totals: g.__events?.data.totals ?? {}, ok: false, reason: "fetch" });
  }
}
