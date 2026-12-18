"use client";
import { useEffect, useState } from "react";

const STEPS = [
  { pct: 100, t: "보통" },
  { pct: 115, t: "크게" },
  { pct: 130, t: "아주 크게" },
];
const KEY = "encore.text";

/** 글자 크기 3단계. 누를 때마다 보통 → 크게 → 아주 크게 순으로 바뀌고, 다음에 와도 유지된다. */
export function TextSize() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const v = Number(window.localStorage.getItem(KEY));
    if (v > 0 && v < STEPS.length) setI(v);
  }, []);
  const next = () => {
    const n = (i + 1) % STEPS.length;
    setI(n);
    window.localStorage.setItem(KEY, String(n));
    document.documentElement.style.fontSize = STEPS[n].pct + "%";
  };
  return (
    <button type="button" onClick={next} aria-label={`글자 크기: 지금 ${STEPS[i].t}. 누르면 바뀝니다`} title={`글자 크기 · ${STEPS[i].t}`} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-line bg-panel px-2.5 text-xs font-bold hover:border-dim/60">
      <span aria-hidden className="text-[0.8em]">가</span>
      <span aria-hidden className="text-[1.15em]">가</span>
      <span className="ml-0.5 hidden font-medium text-dim sm:inline">{STEPS[i].t}</span>
    </button>
  );
}

/** 화면이 그려지기 전에 저장된 글자 크기를 적용한다 (깜빡임 방지) */
export const TEXT_SIZE_BOOT = `try{var s=[100,115,130][Number(localStorage.getItem("${KEY}"))||0];if(s&&s!==100)document.documentElement.style.fontSize=s+"%"}catch(e){}`;
