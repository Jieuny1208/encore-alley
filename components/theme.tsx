"use client";
import { useEffect, useState } from "react";

const MODES = [
  { k: "system", t: "시스템" },
  { k: "light", t: "라이트" },
  { k: "dark", t: "다크" },
] as const;
type Mode = (typeof MODES)[number]["k"];
const KEY = "encore.theme";

const resolve = (m: Mode) => (m === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : m);
const paint = (m: Mode) => {
  document.documentElement.dataset.theme = resolve(m);
};

/** 화면 테마 3가지: 다크(기본, 밤 골목 색) → 시스템(기기 설정을 따름) → 라이트. 다음에 와도 유지된다. */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("dark");
  useEffect(() => {
    const v = window.localStorage.getItem(KEY);
    if (v === "light" || v === "system") setMode(v);
  }, []);
  const next = () => {
    const n = MODES[(MODES.findIndex((x) => x.k === mode) + 1) % MODES.length].k;
    setMode(n);
    window.localStorage.setItem(KEY, n);
    paint(n);
  };
  const t = MODES.find((x) => x.k === mode)!.t;
  return (
    <button type="button" onClick={next} aria-label={`화면 테마: 지금 ${t}. 누르면 바뀝니다`} title={`화면 테마 · ${t}`} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 text-xs text-ink hover:border-dim/60">
      <svg aria-hidden viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {mode === "dark" ? (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        ) : mode === "light" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <>
            <rect x="3" y="4" width="18" height="12" rx="2" />
            <path d="M8 20h8M12 16v4" />
          </>
        )}
      </svg>
      <span className="hidden font-medium text-dim sm:inline">{t}</span>
    </button>
  );
}
