"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

/** 첫 화면 맨 위: 밤 골목에 불이 하나씩 켜지는 그림. 움직임은 CSS 만 쓴다 */
const BUILDINGS = [
  { w: 92, h: 150, roof: "flat", name: "국수" },
  { w: 78, h: 118, roof: "tri", name: "포차" },
  { w: 104, h: 172, roof: "flat", name: "솥밥" },
  { w: 84, h: 132, roof: "awning", name: "와인" },
  { w: 96, h: 160, roof: "tri", name: "다방" },
  { w: 80, h: 124, roof: "flat", name: "분식" },
  { w: 100, h: 166, roof: "awning", name: "치킨" },
  { w: 86, h: 138, roof: "tri", name: "한 잔" },
  { w: 94, h: 152, roof: "flat", name: "주점" },
] as const;
const GAP = 14;
const GROUND = 210;
const STARS = [[40, 30], [130, 62], [215, 22], [300, 80], [388, 38], [470, 14], [545, 70], [640, 30], [720, 58], [810, 20], [880, 74], [955, 36], [60, 96], [760, 100], [500, 104]];

const placed = BUILDINGS.map((b, i) => ({ ...b, i, x: 20 + BUILDINGS.slice(0, i).reduce((a, v) => a + v.w + GAP, 0) }));
const width = 26 + BUILDINGS.reduce((a, v) => a + v.w + GAP, 0);
// 공연 끝난 관객의 한마디. 유행어는 금방 바뀌니 여기 문장만 바꾸면 된다
const TALK = [
  "공연 끝났는데 벌써 집 가라고요?",
  "여운 100%인데 연 가게 0곳 실화냐",
  "2차 어디 가? …다 닫았는데?",
];

const SPARKS = Array.from({ length: 18 }, (_, i) => ({ left: 4 + ((i * 53) % 92), delay: (i % 6) * 0.5, dur: 3 + (i % 4) * 0.7, size: 3 + (i % 3) * 2 }));
const BAND = ["ENCORE ALLEY", "공연 뒤 한 시간 더", "오늘 밤 문 여는 골목", "예약이 모이면 불이 켜진다", "안 열리면 0원"];

export function NightHero() {
  const [lit, setLit] = useState(false);
  const [touched, setTouched] = useState(false);
  const [count, setCount] = useState(0);
  // 처음에는 불 꺼진 골목을 잠깐 보여 준 뒤 스스로 켠다
  useEffect(() => {
    if (touched) return;
    const t = setTimeout(() => setLit(true), 900);
    return () => clearTimeout(t);
  }, [touched]);
  useEffect(() => {
    if (!lit) return;
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      setCount(n);
      if (n >= BUILDINGS.length) clearInterval(t);
    }, 100);
    return () => clearInterval(t);
  }, [lit]);
  const shown = lit ? count : 0;
  return (
    <section className={`night-hero relative overflow-hidden text-white ${lit ? "is-lit" : ""}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {SPARKS.map((k, i) => (
          <span key={i} className="hero-spark" style={{ left: `${k.left}%`, width: k.size, height: k.size, animationDelay: `${k.delay}s`, animationDuration: `${k.dur}s` }} />
        ))}
      </div>
      <div aria-hidden="true" className="night-hero-glow pointer-events-none absolute inset-x-0 bottom-0 h-2/3" />
      <div className="relative mx-auto grid w-full max-w-6xl gap-x-12 px-4 pt-10 sm:px-6 md:pt-14 lg:grid-cols-[1fr_360px]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-bold tracking-wide text-[#ffd58a]">
            <span className="hero-dot h-1.5 w-1.5 rounded-full bg-[#ffb93d]" />
            서울 야간경제 · 공연이 끝난 뒤의 골목
          </p>
          <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.12] tracking-tight sm:text-6xl lg:text-[3.3rem]">
            <span className="hero-off">밤 10시, 골목의 불이 꺼집니다.</span>
            <br />
            <span className="hero-title">앙코르 골목이 다시 켭니다.</span>
          </h1>
        </div>

        {/* 점등 전광판: 좁은 화면에서는 제목 바로 아래, 넓은 화면에서는 오른쪽 */}
        <div className="hero-panel mt-7 self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div className="flex items-center justify-between text-xs font-extrabold tracking-widest">
            <span className="hero-board-time">PM 10:00</span>
            <span className="text-white/45">새문안로5길 · 시연</span>
          </div>
          <p aria-live="polite" className="hero-board-msg mt-3 text-2xl font-extrabold leading-8 sm:text-3xl sm:leading-10">{lit ? `문 연 가게 ${shown}곳` : "전 점포 소등"}</p>
          <p className="mt-1 text-sm font-bold text-white/55">{lit ? "오늘 밤 24:00까지 함께 엽니다" : "예약이 모이길 기다리는 중"}</p>
          <div aria-hidden="true" className="mt-4 flex gap-1.5">
            {BUILDINGS.map((b, i) => <span key={b.name} className={`hero-bulb ${i < shown ? "on" : ""}`} />)}
          </div>
          <p className={`hero-toast mt-4 ${lit ? "show" : ""}`}>방금 예약 1건 · 조건이 맞았습니다</p>
          <button type="button" role="switch" aria-checked={lit} onClick={() => { setTouched(true); setLit((v) => !v); }} className="hero-switch mt-4 flex w-full items-center gap-4 rounded-2xl border border-white/20 bg-white/[0.06] p-3 text-left">
            <span className="hero-switch-track"><span className="hero-switch-knob" /></span>
            <span>
              <span className="block text-[11px] font-bold text-white/60">직접 눌러 보세요</span>
              <span className="block text-lg font-extrabold">{lit ? "골목 불 끄기" : "골목 불 켜기"}</span>
            </span>
          </button>
        </div>

        <div>
          <p className="mt-7 max-w-2xl text-base leading-8 text-white/75 sm:text-lg">
            공연이 끝나고 갈 가게를 <b className="font-bold text-white">미리 예약</b>하면, 일찍 닫던 골목 가게들이 그날 밤만 <b className="font-bold text-white">함께 문을 엽니다.</b> 예약이 모자라면 아무도 손해 보지 않습니다.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/demo" className="hero-cta inline-flex min-h-14 items-center gap-2 rounded-full bg-[#ffb019] px-7 text-base font-extrabold text-[#1a1200]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              30초 시연 보기
            </Link>
            <a href="#start" className="inline-flex min-h-14 items-center rounded-full border border-white/25 bg-white/[0.06] px-6 text-base font-bold text-white hover:bg-white/[0.12]">예약하러 가기</a>
          </div>
          <ul aria-label="공연이 끝난 관객의 한마디" className="mt-7 flex flex-wrap gap-2">
            {TALK.map((t, i) => (
              <li key={t} className={`hero-talk ${i > 1 ? "hidden sm:block" : ""} rounded-2xl rounded-bl-sm border border-white/15 bg-white/[0.09] px-3.5 py-2 text-sm font-bold text-white/90`} style={{ animationDelay: `${i * 0.6}s` }}>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      <div aria-hidden="true" className="relative mx-auto mt-6 w-full max-w-6xl px-0 sm:px-6">
        <svg viewBox={`0 0 ${width} 236`} className="block w-full" preserveAspectRatio="xMidYMax meet">
          {STARS.map(([sx, sy], i) => (
            <circle key={i} cx={(sx / 1000) * width} cy={sy} r={i % 3 === 0 ? 1.6 : 1} fill="#fff" className="hero-star" style={{ animationDelay: `${(i % 5) * 0.7}s` }} />
          ))}
          {placed.map((b) => {
            const top = GROUND - b.h;
            const d = `${b.i * 0.09}s`;
            const cols = b.w > 90 ? 3 : 2;
            const rows = Math.max(2, Math.floor((b.h - 62) / 30));
            const cw = (b.w - 20 - (cols - 1) * 8) / cols;
            return (
              <g key={b.i}>
                <ellipse cx={b.x + b.w / 2} cy={GROUND + 6} rx={b.w * 0.75} ry="16" className="hero-pool" style={{ transitionDelay: d }} />
                {b.roof === "tri" && <path d={`M${b.x - 4} ${top} L${b.x + b.w / 2} ${top - 22} L${b.x + b.w + 4} ${top} Z`} fill="#232c55" />}
                <rect x={b.x} y={top} width={b.w} height={b.h} rx="4" fill="#1b2347" stroke="#2f3a6b" />
                {b.roof === "flat" && <rect x={b.x - 3} y={top - 6} width={b.w + 6} height="8" rx="3" fill="#2a3463" />}
                {Array.from({ length: rows * cols }).map((_, k) => (
                  <rect key={k} x={b.x + 10 + (k % cols) * (cw + 8)} y={top + 14 + Math.floor(k / cols) * 30} width={cw} height="20" rx="2.5" className="hero-win" style={{ transitionDelay: `${b.i * 0.09 + (k % 3) * 0.04}s` }} />
                ))}
                {b.roof === "awning" && <path d={`M${b.x - 5} ${GROUND - 44} h${b.w + 10} l-6 12 h-${b.w - 2} Z`} className="hero-awning" style={{ transitionDelay: d }} />}
                <rect x={b.x + b.w / 2 - 11} y={GROUND - 30} width="22" height="30" rx="2" className="hero-door" style={{ transitionDelay: d }} />
                <text x={b.x + b.w / 2} y={GROUND - 36} textAnchor="middle" className="hero-sign" style={{ transitionDelay: d }}>{b.name}</text>
              </g>
            );
          })}
          <rect x="0" y={GROUND} width={width} height="26" fill="#0a0e20" />
          <rect x="0" y={GROUND} width={width} height="1.5" fill="#39457a" />
        </svg>
      </div>
      <div aria-hidden="true" className="hero-band">
        <div className="hero-band-run">
          {[0, 1].map((r) => (
            <span key={r} className="flex shrink-0 items-center">
              {BAND.map((t) => <span key={t} className="flex items-center"><span className="px-5">{t}</span><span>✦</span></span>)}
            </span>
          ))}
        </div>
      </div>
      <dl className="hero-stats relative grid grid-cols-3 text-white">
        {[
          ["74%", "새문안로5길 가게가 밤 10시 전에 닫음"],
          ["1,067곳", "팀이 직접 조사한 골목 가게 영업시간"],
          ["0원", "골목이 안 열리면 관객·점주 비용"],
        ].map(([n, t]) => (
          <div key={n} className="border-l border-white/10 px-3 py-6 text-center first:border-l-0 sm:py-8">
            <dt className="text-2xl font-extrabold tabular-nums text-[#ffc24d] sm:text-4xl">{n}</dt>
            <dd className="mx-auto mt-1 max-w-[16rem] text-[11px] leading-4 text-white/65 sm:text-sm sm:leading-5">{t}</dd>
          </div>
        ))}
      </dl>
      <div aria-hidden="true" className="hero-fade" />
    </section>
  );
}
