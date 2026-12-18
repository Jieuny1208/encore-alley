"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Action } from "./actions";

const ALLEY_KEY = "encore.alley";
/** 지금 보는 골목. 주소의 ?alley= 가 먼저이고, 없으면 마지막으로 고른 골목. 둘 다 없으면 null(기본 골목) */
export const currentAlley = () => {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search).get("alley");
  try {
    if (q) window.localStorage.setItem(ALLEY_KEY, q);
    return q ?? window.localStorage.getItem(ALLEY_KEY);
  } catch {
    return q;
  }
};
/** 골목을 고른다. 이후 모든 화면이 이 골목을 따른다 */
export const chooseAlley = (id: string) => {
  try {
    window.localStorage.setItem(ALLEY_KEY, id);
  } catch {}
};
const ROOM_KEY = "encore.room";
/** 시연 방. 주소의 ?room= 이 먼저이고, 없으면 이 탭에서 마지막으로 쓴 방. 없으면 null(모두가 함께 쓰는 골목) */
export const currentRoom = () => {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search).get("room");
  const ok = (v: string | null) => (v && /^[A-Z0-9]{4,8}$/.test(v) ? v : null);
  try {
    if (ok(q)) window.sessionStorage.setItem(ROOM_KEY, q!);
    return ok(q) ?? ok(window.sessionStorage.getItem(ROOM_KEY));
  } catch {
    return ok(q);
  }
};
export const newRoom = () => Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
/** 폰 틀 안에 끼워 넣은 화면인지 (/demo 의 관객·점주 화면) */
export const isEmbed = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("embed") === "1";

/** 다른 골목이나 시연 방을 보고 있으면 주소에 붙인다 */
export const withAlley = (path: string) => {
  const add = (p: string, k: string, v: string | null) => (v ? `${p}${p.includes("?") ? "&" : "?"}${k}=${encodeURIComponent(v)}` : p);
  return add(add(path, "alley", currentAlley()), "room", currentRoom());
};

/** 서버 상태를 1.2초마다 다시 읽는다 */
export function useLive<T>(query: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!query) return;
    const mine = ++seq.current;
    try {
      const r = await fetch(withAlley(`/api/state?${query}`), { cache: "no-store" });
      const j = await r.json();
      // 늦게 도착한 옛 응답은 버린다 (버튼을 누른 직후 화면이 되돌아가지 않게)
      if (!alive.current || mine !== seq.current) return;
      if (!r.ok) setError(j.error ?? "불러오지 못했어요.");
      else {
        setData(j as T);
        setError(null);
      }
    } catch {
      if (alive.current) setError("서버에 연결하지 못했어요. 다시 시도하는 중이에요.");
    }
  }, [query]);

  useEffect(() => {
    alive.current = true;
    load();
    // 탭이 가려져 있으면 쉬고, 다시 보이면 바로 읽는다
    const tick = () => { if (!document.hidden) load(); };
    const t = setInterval(tick, 1200);
    document.addEventListener("visibilitychange", tick);
    return () => {
      alive.current = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [load]);

  return { data, error, reload: load };
}

/** 동작 요청. 실패하면 사용자에게 보여 줄 문장을 돌려준다 */
export async function act(action: Action, alley?: string): Promise<string | null> {
  try {
    const r = await fetch("/api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...action, alley: alley ?? currentAlley() ?? undefined, room: currentRoom() ?? undefined }),
    });
    if (r.ok) return null;
    const j = await r.json().catch(() => ({}));
    return j.error ?? "요청을 처리하지 못했어요.";
  } catch {
    return "서버에 연결하지 못했어요.";
  }
}

/** 브라우저에 저장하는 값 (기기 식별자, 별명, 고른 가게) */
export function useStored(key: string, make?: () => string) {
  const [value, setValue] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let v = localStorage.getItem(key);
    if (!v && make) {
      v = make();
      localStorage.setItem(key, v);
    }
    setValue(v);
    setReady(true);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- make는 처음 한 번만 쓴다
  const set = useCallback(
    (v: string | null) => {
      if (v == null) localStorage.removeItem(key);
      else localStorage.setItem(key, v);
      setValue(v);
    },
    [key],
  );
  return [value, set, ready] as const;
}

export const newId = () => "c" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const won = (n: number) => n.toLocaleString("ko-KR") + "원";
/** 걷는 거리 표기: 1km 미만은 m, 그 이상은 km(소수 한 자리) */
export const meters = (m: number | null | undefined) => (m == null ? "" : m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`);
export const man = (n: number) => {
  const v = Math.round(n / 1000) / 10;
  return (v > 0 ? "+" : "") + v.toLocaleString("ko-KR") + "만 원";
};

export type Role = "audience" | "owner";
const ROLE_EVENT = "encore:role";
/** 첫 화면에서 고른 역할 (관객 / 사장님). set 을 주면 그 화면에 들어올 때 역할을 그걸로 맞춘다 */
export function useRole(set?: Role) {
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => {
    // 폰 틀 안에 끼운 화면은 역할을 저장하지 않는다 (관객·점주 틀이 서로 덮어쓰지 않게)
    if (set && isEmbed()) return setRole(set);
    if (set && window.localStorage.getItem("encore.role") !== set) {
      window.localStorage.setItem("encore.role", set);
      window.dispatchEvent(new Event(ROLE_EVENT)); // 먼저 그려진 헤더·하단 메뉴에도 알린다
    }
    const read = () => {
      const v = window.localStorage.getItem("encore.role");
      document.documentElement.dataset.role = v ?? "";
      setRole(v === "audience" || v === "owner" ? v : null);
    };
    read();
    // 다른 곳(홈의 「관객 화면으로 바꾸기」, 헤더의 역할 메뉴, 다른 탭)에서 역할을 바꾸면 바로 따라간다
    window.addEventListener(ROLE_EVENT, read);
    window.addEventListener("storage", read);
    return () => { window.removeEventListener(ROLE_EVENT, read); window.removeEventListener("storage", read); };
  }, [set]);
  const choose = (r: Role | null) => {
    if (r) window.localStorage.setItem("encore.role", r);
    else window.localStorage.removeItem("encore.role");
    document.documentElement.dataset.role = r ?? "";
    setRole(r);
    window.dispatchEvent(new Event(ROLE_EVENT));
  };
  return [role, choose] as const;
}
