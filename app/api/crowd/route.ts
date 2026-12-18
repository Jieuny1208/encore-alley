// 서울 실시간 도시데이터(OA-21285) 실시간 인구. 열린 골목 지도의 혼잡도 표시에 쓴다.
// SEOUL_API_KEY 가 없으면 공개 sample 키로 호출한다(이 키는 광화문·덕수궁만 응답).
export const dynamic = "force-dynamic";

const AREAS = ["광화문·덕수궁", "인사동", "DDP(동대문디자인플라자)", "성수카페거리", "건대입구역", "잠실종합운동장", "여의도한강공원", "혜화역", "익선동", "이태원 관광특구", "서촌"];
const KEY = process.env.SEOUL_API_KEY || "sample";

type Crowd = { area: string; level: string | null; min: number | null; max: number | null; time: string | null };
const g = globalThis as unknown as { __crowd?: { at: number; data: Crowd[] } };

async function one(area: string): Promise<Crowd> {
  const none: Crowd = { area, level: null, min: null, max: null, time: null };
  try {
    const r = await fetch(`http://openapi.seoul.go.kr:8088/${KEY}/json/citydata_ppltn/1/5/${encodeURIComponent(area)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    const j = (await r.json()) as Record<string, unknown>;
    const row = (j["SeoulRtd.citydata_ppltn"] as Record<string, string>[] | undefined)?.[0];
    if (!row || row.AREA_NM !== area) return none; // sample 키는 요청과 다른 장소를 돌려주므로 버린다
    return {
      area,
      level: row.AREA_CONGEST_LVL ?? null,
      min: Number(row.AREA_PPLTN_MIN) || null,
      max: Number(row.AREA_PPLTN_MAX) || null,
      time: row.PPLTN_TIME ?? null,
    };
  } catch {
    return none;
  }
}

export async function GET() {
  const now = Date.now();
  if (!g.__crowd || now - g.__crowd.at > 5 * 60 * 1000) {
    g.__crowd = { at: now, data: await Promise.all(AREAS.map(one)) };
  }
  return Response.json({ areas: g.__crowd.data, sampleKey: KEY === "sample" });
}
