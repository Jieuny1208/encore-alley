"use client";
import { useEffect, useState } from "react";

const STEPS = [
  { pct: 100, t: "보통" },
  { pct: 120, t: "크게" },
  { pct: 135, t: "아주 크게" },
];
const KEY = "encore.text";
const EVENT = "encore:text";

/** 글자 크기 3단계. 누를 때마다 보통 → 크게 → 아주 크게 순으로 바뀌고, 다음에 와도 유지된다. */
export function TextSize() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const read = () => {
      const v = Number(window.localStorage.getItem(KEY));
      setI(v > 0 && v < STEPS.length ? v : 0);
    };
    read();
    // 머리글과 메뉴 안, 두 곳에 같은 단추가 있어서 한쪽에서 바꾸면 다른 쪽도 따라간다
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const next = () => {
    const n = (i + 1) % STEPS.length;
    setI(n);
    window.localStorage.setItem(KEY, String(n));
    document.documentElement.style.fontSize = n === 0 ? "" : STEPS[n].pct + "%"; // 보통은 기본 크기(globals.css)로 돌아간다
    // 글자를 키운 휴대폰 화면에서는 머리글 단추 일부를 메뉴 안으로 옮긴다 (globals.css)
    if (n === 0) delete document.documentElement.dataset.text;
    else document.documentElement.dataset.text = String(n);
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <button type="button" onClick={next} aria-label={`글자 크기: 지금 ${STEPS[i].t}. 누르면 바뀝니다`} title={`글자 크기 · ${STEPS[i].t}`} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-line bg-panel px-2.5 text-xs font-bold hover:border-dim/60">
      <span aria-hidden className="text-[0.8em]">가</span>
      <span aria-hidden className="text-[1.15em]">가</span>
      <span className="ml-0.5 hidden font-medium text-dim sm:inline">{STEPS[i].t}</span>
    </button>
  );
}
