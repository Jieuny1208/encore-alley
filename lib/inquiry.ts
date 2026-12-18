// 문의·기능 요청 보관. 상태와 같은 표(encore_state)의 "inquiries" 줄에 모아 둔다. Supabase가 없으면 서버 메모리.
export const KINDS = ["문의", "기능 요청", "오류 신고"] as const;
/** 골목 단위 참여 신청(/join). 문의 양식의 구분에는 나오지 않고 문의함에만 모인다 */
export const JOIN = "참여 신청" as const;
export const WHO = ["관객", "사장님", "자치구·상인회", "기타"] as const;
export type Inquiry = { id: string; at: string; kind: (typeof KINDS)[number] | typeof JOIN; who: (typeof WHO)[number]; text: string; contact?: string };

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = () => ({ apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" });
const g = globalThis as unknown as { __inquiries?: Inquiry[] };
const MAX = 500;

async function read(): Promise<Inquiry[]> {
  if (!URL_ || !KEY) return g.__inquiries ?? [];
  const r = await fetch(`${URL_}/rest/v1/encore_state?id=eq.inquiries&select=data`, { headers: headers(), cache: "no-store" });
  if (!r.ok) throw new Error(`문의 읽기 실패 (${r.status})`);
  const rows = (await r.json()) as { data: { items?: Inquiry[] } }[];
  return rows[0]?.data.items ?? [];
}

export async function addInquiry(v: Omit<Inquiry, "id" | "at">): Promise<number> {
  const items = [...(await read()), { ...v, id: Math.random().toString(36).slice(2, 10), at: new Date().toISOString() }].slice(-MAX);
  if (!URL_ || !KEY) {
    g.__inquiries = items;
    return items.length;
  }
  const r = await fetch(`${URL_}/rest/v1/encore_state`, {
    method: "POST",
    headers: { ...headers(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: "inquiries", data: { items } }),
  });
  if (!r.ok) throw new Error(`문의 저장 실패 (${r.status})`);
  return items.length;
}

/** 공개 화면에는 건수만 보여 준다 (내용과 연락처는 싣지 않는다) */
export async function inquiryCounts() {
  const items = await read();
  return { total: items.length, byKind: KINDS.map((k) => ({ kind: k, n: items.filter((i) => i.kind === k).length })) };
}

/** 문의함: 운영자 암호를 확인한 요청에만 내용을 돌려준다 (최근 것부터) */
export async function listInquiries(): Promise<Inquiry[]> {
  return [...(await read())].reverse();
}
