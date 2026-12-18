import type { State } from "./engine";
import { alleyId, DEFAULT_ALLEY, makeState } from "./seed";
import { apply, type Action } from "./actions";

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

const row = (alley: string) => (alley === DEFAULT_ALLEY ? "main" : alley);

async function sbRead(alley: string): Promise<State | null> {
  const r = await fetch(`${SB_URL}/rest/v1/encore_state?id=eq.${row(alley)}&select=data`, { headers: sbHeaders(), cache: "no-store" });
  if (!r.ok) throw new Error(`Supabase 읽기 실패 (${r.status})`);
  const rows = (await r.json()) as { data: State }[];
  return rows[0]?.data ?? null;
}

async function sbWrite(alley: string, state: State): Promise<void> {
  const r = await fetch(`${SB_URL}/rest/v1/encore_state`, {
    method: "POST",
    headers: { ...sbHeaders(), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: row(alley), data: state }),
  });
  if (!r.ok) throw new Error(`Supabase 쓰기 실패 (${r.status})`);
}

export async function readState(alleyIn?: string | null): Promise<State> {
  const alley = alleyId(alleyIn);
  if (useSupabase) {
    const s = await sbRead(alley);
    if (s) return s;
    const fresh = makeState("start", alley);
    await sbWrite(alley, fresh);
    return fresh;
  }
  const all = (g.__encoreAll ??= {});
  return (all[alley] ??= makeState("start", alley));
}

export async function dispatch(action: Action, alleyIn?: string | null): Promise<State> {
  const alley = alleyId(alleyIn);
  const next = apply(await readState(alley), action, Date.now());
  if (useSupabase) await sbWrite(alley, next);
  else (g.__encoreAll ??= {})[alley] = next;
  return next;
}

export const storeKind = useSupabase ? "supabase" : "memory";
