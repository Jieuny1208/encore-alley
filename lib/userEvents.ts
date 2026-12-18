// 주최자가 직접 등록한 팝업·소규모 공연. 공공 문화행사 정보에 없는 행사를 채운다.
// 운영자가 문의함에서 '게시'를 눌러야 화면에 나온다. 상태와 같은 표의 "events-user" 줄에 모아 둔다.
export const EVENT_KINDS = ["팝업", "소규모 공연", "플리마켓", "전시", "기타"] as const;
export type UserEvent = {
  id: string; at: string; alley: string; title: string; kind: (typeof EVENT_KINDS)[number];
  place: string; date: string; time: string; link?: string; contact: string; approved: boolean;
};

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const headers = () => ({ apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" });
const g = globalThis as unknown as { __userEvents?: UserEvent[] };
const MAX = 300;

async function read(): Promise<UserEvent[]> {
  if (!URL_ || !KEY) return g.__userEvents ?? [];
  const r = await fetch(`${URL_}/rest/v1/encore_state?id=eq.events-user&select=data`, { headers: headers(), cache: "no-store" });
  if (!r.ok) throw new Error(`행사 읽기 실패 (${r.status})`);
  const rows = (await r.json()) as { data: { items?: UserEvent[] } }[];
  return rows[0]?.data.items ?? [];
}
async function write(items: UserEvent[]) {
  if (!URL_ || !KEY) {
    g.__userEvents = items;
    return;
  }
  const r = await fetch(`${URL_}/rest/v1/encore_state`, {
    method: "POST",
    headers: { ...headers(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: "events-user", data: { items } }),
  });
  if (!r.ok) throw new Error(`행사 저장 실패 (${r.status})`);
}

export async function addUserEvent(v: Omit<UserEvent, "id" | "at" | "approved">) {
  await write([...(await read()), { ...v, id: Math.random().toString(36).slice(2, 10), at: new Date().toISOString(), approved: false }].slice(-MAX));
}
export const listUserEvents = async () => [...(await read())].reverse();
export async function setApproved(id: string, on: boolean) {
  const items = await read();
  if (!items.some((i) => i.id === id)) throw new Error("행사를 찾을 수 없습니다.");
  await write(items.map((i) => (i.id === id ? { ...i, approved: on } : i)));
}
export async function removeUserEvent(id: string) {
  await write((await read()).filter((i) => i.id !== id));
}
/** 그날 열리는, 게시가 승인된 행사만 (연락처는 싣지 않는다) */
export async function approvedOn(day: string) {
  return (await read()).filter((i) => i.approved && i.date === day).map((i) => ({ alley: i.alley, title: i.title, kind: i.kind, place: i.place, time: i.time, link: i.link }));
}
