import type { State } from "./engine";
import { alleyId, DEFAULT_ALLEY, makeState, withAllShops } from "./seed";
import { apply, describe, type Action } from "./actions";

// 저장소. 기본은 서버 메모리(노트북 한 대로 시연할 때).
// SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 있으면 Supabase 표 한 줄에 저장한다(Vercel 배포용).
const g = globalThis as unknown as { __encoreAll?: Record<string, State> };

const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = Boolean(SB_URL && SB_KEY);

const sbHeaders = () => ({
  apikey: SB_KEY!,
  Authorization: `Bearer ${SB_KEY}`,
  "Content-Type": "application/json",
});

/** 시연 방 번호: 영문 대문자·숫자 4~8자만 받는다. 방이 있으면 그 방만의 상태 줄을 쓴다 */
export const roomId = (v: string | null | undefined) => (v && /^[A-Z0-9]{4,8}$/.test(v) ? v : null);
const ROOM_TTL = 2 * 60 * 60 * 1000; // 방은 마지막 조작 2시간 뒤 지운다
const row = (alley: string, room: string | null) => (room ? `room-${room}-${alley}` : alley === DEFAULT_ALLEY ? "main" : alley);

/** 오래된 시연 방 줄을 지운다 (새 방이 만들어질 때 한 번, 실패해도 무시) */
async function sweepRooms(now: number) {
  try {
    await fetch(`${SB_URL}/rest/v1/encore_state?id=like.room-*&data->>updatedAt=lt.${now - ROOM_TTL}`, { method: "DELETE", headers: sbHeaders() });
  } catch {}
}

async function sbRead(alley: string, room: string | null): Promise<State | null> {
  const r = await fetch(`${SB_URL}/rest/v1/encore_state?id=eq.${row(alley, room)}&select=data`, { headers: sbHeaders(), cache: "no-store" });
  if (!r.ok) throw new Error(`Supabase 읽기 실패 (${r.status})`);
  const rows = (await r.json()) as { data: State }[];
  return rows[0]?.data ?? null;
}

async function sbWrite(alley: string, room: string | null, state: State): Promise<void> {
  const r = await fetch(`${SB_URL}/rest/v1/encore_state`, {
    method: "POST",
    headers: { ...sbHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: row(alley, room), data: state }),
  });
  if (!r.ok) throw new Error(`Supabase 쓰기 실패 (${r.status})`);
}

// 시연 방은 예약 한 건이면 골목이 켜지는 '확정 직전'에서 시작한다
const fresh = (alley: string, room: string | null): State => (room ? { ...makeState("almost", alley), updatedAt: Date.now() } : makeState("start", alley));

export async function readState(alleyIn?: string | null, roomIn?: string | null): Promise<State> {
  const alley = alleyId(alleyIn);
  const room = roomId(roomIn);
  if (useSupabase) {
    const s = await sbRead(alley, room);
    if (s) return withAllShops(s);
    const f = fresh(alley, room);
    await sbWrite(alley, room, f);
    if (room) await sweepRooms(Date.now());
    return f;
  }
  const all = (g.__encoreAll ??= {});
  return withAllShops((all[row(alley, room)] ??= fresh(alley, room)));
}

export async function dispatch(action: Action, alleyIn?: string | null, roomIn?: string | null): Promise<State> {
  const alley = alleyId(alleyIn);
  const room = roomId(roomIn);
  const prev = await readState(alley, room);
  const now = Date.now();
  let next = apply(prev, action, now);
  const lines = describe(prev, next, action).map((text) => ({ t: now, text }));
  next = { ...next, log: [...(action.type === "reset" ? [] : (prev.log ?? [])), ...lines].slice(-12) };
  if (useSupabase) await sbWrite(alley, room, next);
  else (g.__encoreAll ??= {})[row(alley, room)] = next;
  return next;
}

export const storeKind = useSupabase ? "supabase" : "memory";
