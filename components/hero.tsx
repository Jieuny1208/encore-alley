"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ALLEYS } from "@/lib/seed";
import { CURVE_AT, closedAt, seoulMinutes } from "@/lib/closeCurve";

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

// 해치(서울특별시, 공공누리 제4유형): 건물 사이에 따로 자리를 내어 세운다. 원본 그림을 비율 그대로 줄이기만 하고,
// 건물·가로등·글자와 겹치지 않게 한다(가로등은 홀수 번째 건물 뒤에 서므로 해치는 짝수 번째 뒤에만 세우고, 화면 오른쪽 아래 챗봇 단추 자리도 피한다). 골목이 꺼져 있을 때는 아예 그리지 않는다. 불은 왼쪽부터 한 칸씩 켜지는데 해치도 그 줄의 한 칸이다(가게, 가게, 가게, 해치, 가게 … 순서).
type Spot = { after: number; file: "sit" | "idea" | "basic"; w: number; h: number };
// seq: 왼쪽부터 센 차례(가게와 해치를 함께 센다). 불 켜지는 순서와 시간 간격이 이 값을 따른다
const STEP = 0.09;
function lay(shops: readonly (typeof BUILDINGS)[number][], spots: readonly Spot[], lampsAfter: readonly number[]) {
  const slotBefore = (i: number) => spots.filter((h) => h.after < i).reduce((a, h) => a + h.w + GAP, 0);
  const placed = shops.map((b, i) => ({ ...b, i, seq: i + spots.filter((h) => h.after < i).length, x: 20 + shops.slice(0, i).reduce((a, v) => a + v.w + GAP, 0) + slotBefore(i) }));
  const haechi = spots.map((h, n) => ({ ...h, seq: h.after + 1 + n, x: placed[h.after].x + placed[h.after].w + GAP }));
  const width = 26 + shops.reduce((a, v) => a + v.w + GAP, 0) + slotBefore(shops.length);
  // 가로등: 건물 사이에 세운다. 불이 꺼져 있어도 은은하게 켜져 있다
  const lamps = lampsAfter.map((k) => placed[k].x + placed[k].w + GAP / 2);
  return { placed, haechi, width, lamps };
}
// 넓은 화면: 가게 9곳 사이에 해치 세 마리. 원본 427×518, 432×705, 519×575 의 비율 그대로
const WIDE = lay(BUILDINGS, [{ after: 2, file: "sit", w: 76, h: 92 }, { after: 4, file: "idea", w: 71, h: 116 }, { after: 6, file: "basic", w: 88, h: 98 }], [1, 3, 5, 7]);
// 좁은 화면(휴대폰): 한 줄에 다 넣으면 해치가 너무 작아지므로 가게를 6곳으로 줄이고 해치를 가게만 한 크기로 세운다
const NARROW = lay([0, 1, 2, 4, 6, 8].map((k) => BUILDINGS[k]), [{ after: 1, file: "sit", w: 107, h: 130 }, { after: 2, file: "idea", w: 104, h: 170 }, { after: 3, file: "basic", w: 126, h: 140 }], [0, 4]);
const ROWS = [{ ...WIDE, cls: "hidden w-full sm:block" }, { ...NARROW, cls: "block w-full sm:hidden" }];
// 공연 끝난 관객의 한마디. 유행어는 금방 바뀌니 여기 문장만 바꾸면 된다
const TALK = [
  "공연 끝났는데 벌써 집 가라고요?",
  "여운 100%인데 연 가게 0곳 실화냐",
  "2차 어디 가? …다 닫았는데?",
];

// 첫 질문에 나오는 장소. 닫는 비율은 팀이 조사한 골목 값(lib/seed)을 그대로 쓴다
const VENUES = [
  { id: "gwanghwamun", t: "세종문화회관", k: "공연" },
  { id: "seongsu", t: "성수 연무장길", k: "팝업·전시" },
  { id: "ddp", t: "DDP", k: "전시·행사" },
  { id: "daehakro", t: "대학로 소극장", k: "연극" },
];
type Step = "ask" | "dark" | "lit";

const clock = (t: number) => `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;

const SPARKS = Array.from({ length: 18 }, (_, i) => ({ left: 4 + ((i * 53) % 92), delay: (i % 6) * 0.5, dur: 3 + (i % 4) * 0.7, size: 3 + (i % 3) * 2 }));
const BAND = ["ENCORE ALLEY", "공연 뒤 한 시간 더", "오늘 밤 문 여는 골목", "예약이 모이면 불이 켜진다", "안 열리면 0원"];

export function NightHero() {
  // 고르기 → 닫힌 골목 확인 → 내 예약으로 점등
  const [step, setStep] = useState<Step>("ask");
  const [pick, setPick] = useState("gwanghwamun");
  const [count, setCount] = useState(0);
  const [near, setNear] = useState<Record<string, { all: number }> | null>(null);
  // 지금 서울 시각(분). 처음 그릴 때는 비워 두고 화면이 뜬 뒤에 채운다. 주소에 ?t=23:10 을 붙이면 그 시각으로 본다
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("t")?.match(/^(\d{1,2}):(\d{2})$/);
    const fixed = m ? ((+m[1] % 24) * 60 + +m[2] < 360 ? (+m[1] % 24) * 60 + +m[2] + 1440 : (+m[1] % 24) * 60 + +m[2]) : null;
    const tick = () => setNow(fixed ?? seoulMinutes(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  const lit = step === "lit";
  // 휴대폰 폭에서는 골목 그림의 가게 수가 다르다. 전광판의 「문 연 가게」 수도 그림과 같게 센다
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 639px)");
    const sync = () => setNarrow(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  const total = narrow ? NARROW.placed.length : WIDE.placed.length;
  // 들어오면 골목이 저절로 켜졌다가 다시 꺼지기를 되풀이한다(고르기 단계에서만). 움직임을 줄인 기기에서는 켜진 채로 둔다
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    if (step !== "ask") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let on = false;
    let id: ReturnType<typeof setTimeout>;
    const flip = () => {
      on = !on;
      setIntro(on);
      // 켜진 시간은 해치가 다 나온 뒤에도 잠시 머물 만큼 둔다
      if (!still) id = setTimeout(flip, on ? 3200 : 1300);
    };
    id = setTimeout(flip, 450);
    return () => clearTimeout(id);
  }, [step]);
  const glow = lit || (step === "ask" && intro);
  const a = ALLEYS[pick];
  const where = a.name.includes(a.district) ? a.name : `${a.district} ${a.name}`;
  const close = a.close ?? { rate: 0, n: 0, at: "" };
  // 저녁 8시부터는 지금 시각까지 닫은 비율, 그 전에는 밤 10시에 닫을 비율을 말한다
  const live = now === null ? null : closedAt(pick, now);
  // 오늘 주변에서 실제로 열리는 행사 수(서울시 문화행사 정보). 못 받아오면 줄을 숨긴다
  useEffect(() => {
    fetch("/api/events").then((r) => r.json()).then((d) => { if (d?.ok) setNear(d.totals); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!lit) return;
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      setCount(n);
      if (n >= total) clearInterval(t);
    }, 100);
    return () => clearInterval(t);
  }, [lit, total]);
  const shown = lit ? Math.min(count, total) : 0;
  return (
    <section className={`night-hero relative overflow-hidden text-white ${glow ? "is-lit" : step === "dark" ? "is-hit" : ""}`}>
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
          {/* 큰 제목: 지금의 골목(취소선)과 이 서비스가 하는 일 한 줄 */}
          <h1 className="mt-6 text-[2.2rem] font-extrabold leading-[1.15] tracking-tight sm:text-6xl lg:text-[3.3rem]">
            <span className="hero-off">밤 10시, 불 꺼진 골목.</span>
            <br />
            <span className="hero-title">예약 하나로 골목을 깨웁니다.</span>
          </h1>
        </div>

        {/* 점등 전광판: 좁은 화면에서는 제목 바로 아래, 넓은 화면에서는 오른쪽 */}
        <div className="hero-panel mt-7 flex min-h-[20.5rem] lg:min-h-[26rem] flex-col self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div className="flex items-center justify-between text-xs font-extrabold tracking-widest">
            <span className="hero-board-time">{now === null ? "오늘 밤 서울" : `지금 ${clock(now)}`}</span>
            <span className="text-white/45">{step === "ask" ? "1 / 3 고르기" : step === "dark" ? "2 / 3 지금 골목" : "3 / 3 점등"}</span>
          </div>
          <div aria-live="polite" className="flex flex-1 flex-col">
            {step === "ask" && (
              <>
                <h2 className="mt-4 text-2xl font-extrabold leading-8 sm:text-[1.7rem] sm:leading-9">오늘 밤,<br />어디서 나오세요?</h2>
                <p className="mt-1 text-sm font-bold text-white/60">누르면 그 골목의 지금 모습이 나와요</p>
                <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                  {VENUES.map((v, i) => (
                    <button key={v.id} type="button" onClick={() => { setPick(v.id); setStep("dark"); }} className="hero-ticket text-left" style={{ animationDelay: `${i * 0.35}s` }}>
                      <span className="block text-xs font-extrabold tracking-wide text-[#ffb019]">{v.k}</span>
                      <span className="mt-0.5 block text-[0.9375rem] font-extrabold leading-5">{v.t}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === "dark" && (
              <>
                <p className="mt-4 text-sm font-bold text-white/55">{where}</p>
                {live ? (
                  <>
                    <p className="hero-hit mt-1 text-[1.7rem] font-extrabold leading-9">지금 {clock(now!)},<br />가게 {live.pct}%가 문을 닫았어요</p>
                    <p className="mt-2 text-base font-extrabold text-white">이대로 집에 가실 건가요?</p>
                  </>
                ) : (
                  <>
                    <p className="hero-hit mt-1 text-[1.7rem] font-extrabold leading-9">밤 10시가 되면<br />가게 {close.rate}%가 문을 닫아요</p>
                    <p className="mt-2 text-base font-extrabold text-white">공연이 끝나면 어디로 가실 건가요?</p>
                  </>
                )}
                <p className="mt-2 text-xs leading-5 text-white/50">
                  팀이 조사한 가게 {live ? live.n : close.n}곳 기준 ({live ? CURVE_AT : close.at})
                  {near?.[pick]?.all ? ` · 오늘 주변 행사 ${near[pick].all}건` : ""}
                </p>
                <div className="mt-auto pt-4">
                  <p className="mb-2 text-sm font-bold text-[#ffd58a]">1팀만 더 모이면 열립니다 <span className="font-medium text-white/45">(예시)</span></p>
                  <button type="button" onClick={() => setStep("lit")} className="hero-cta flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#ffb019] px-4 text-base font-extrabold text-[#1a1200]">
                    <span aria-hidden="true">🔥</span> 내 예약 1건으로 불 켜기
                  </button>
                  <button type="button" onClick={() => setStep("ask")} className="mt-2 min-h-9 w-full text-xs font-bold text-white/55 underline underline-offset-2">다른 곳 고르기</button>
                </div>
              </>
            )}
            {step === "lit" && (
              <>
                <p className="mt-4 text-sm font-bold text-white/55">{where}</p>
                <p className="hero-board-msg mt-1 text-[1.7rem] font-extrabold leading-9">문 연 가게 {shown}곳</p>
                <p className="mt-1 text-sm font-bold text-white/70">마지막 한 팀이 채워져 오늘 밤 24:00까지 함께 엽니다</p>
                <div aria-hidden="true" className="mt-4 flex gap-1.5">
                  {Array.from({ length: total }, (_, i) => <span key={i} className={`hero-bulb ${i < shown ? "on" : ""}`} />)}
                </div>
                <p className="hero-toast show mt-4 self-start">방금 내 예약 1건 · 조건이 맞았습니다</p>
                <div className="mt-auto pt-4">
                  <Link href={`/audience?alley=${pick}`} className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-[#ffb019] px-4 text-[0.9375rem] font-extrabold text-[#1a1200]">이 골목 실제로 예약해 보기 →</Link>
                  <button type="button" onClick={() => { setCount(0); setStep("ask"); }} className="mt-2 min-h-9 w-full text-xs font-bold text-white/55 underline underline-offset-2">처음부터 다시</button>
                </div>
              </>
            )}
          </div>
          <p className="mt-3 border-t border-white/10 pt-2 text-xs leading-5 text-white/45">설명을 위한 예시 화면입니다.</p>
        </div>

        <div>
          <p className="mt-6 max-w-2xl text-lg font-bold leading-8 text-white/85 sm:text-xl">
            예약이 모이면 일찍 닫던 가게가 <b className="font-extrabold text-[#ffc24d]">밤 12시까지</b> 엽니다. 안 모이면 <b className="font-extrabold text-[#ffc24d]">0원.</b>
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {/* 위 전광판에서 공연장을 골랐으면 그 골목의 예약 화면으로 간다 */}
            <Link href={step === "ask" ? "/audience" : `/audience?alley=${pick}`} className="hero-cta inline-flex min-h-14 items-center gap-2 rounded-full bg-[#ffb019] px-7 text-lg font-extrabold text-[#1a1200]">
              오늘 밤 갈 가게 고르기 <span aria-hidden="true">→</span>
            </Link>
            <Link href="/demo" className="inline-flex min-h-14 items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-6 text-base font-bold text-white hover:bg-white/[0.12]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              30초 시연 보기
            </Link>
          </div>
          <ul aria-label="공연이 끝난 관객의 한마디" className="mt-7 flex flex-wrap gap-2">
            {TALK.map((t, i) => (
              <li key={t} className={`hero-talk ${i > 1 ? "hidden sm:block" : ""} rounded-2xl rounded-bl-sm border border-white/15 bg-white/[0.09] px-3.5 py-2 text-sm font-bold text-white/90`} style={{ animationDelay: `${i * 0.6}s` }}>{t}</li>
            ))}
          </ul>
        </div>
      </div>

      <div aria-hidden="true" className="relative mx-auto mt-6 w-full max-w-6xl px-0 sm:px-6">
        {ROWS.map(({ placed, haechi, width, lamps, cls }) => (
        <svg key={cls} viewBox={`0 0 ${width} 236`} className={cls} preserveAspectRatio="xMidYMax meet">
          {STARS.map(([sx, sy], i) => (
            <circle key={i} cx={(sx / 1000) * width} cy={sy} r={i % 3 === 0 ? 1.6 : 1} fill="#fff" className="hero-star" style={{ animationDelay: `${(i % 5) * 0.7}s` }} />
          ))}
          {placed.map((b) => {
            const top = GROUND - b.h;
            const d = `${(b.seq * STEP).toFixed(2)}s`;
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
                  <rect key={k} x={b.x + 10 + (k % cols) * (cw + 8)} y={top + 14 + Math.floor(k / cols) * 30} width={cw} height="20" rx="2.5" className="hero-win" style={{ transitionDelay: `${(b.seq * STEP + (k % 3) * 0.04).toFixed(2)}s` }} />
                ))}
                {b.roof === "awning" && <path d={`M${b.x - 5} ${GROUND - 44} h${b.w + 10} l-6 12 h-${b.w - 2} Z`} className="hero-awning" style={{ transitionDelay: d }} />}
                <rect x={b.x + b.w / 2 - 11} y={GROUND - 30} width="22" height="30" rx="2" className="hero-door" style={{ transitionDelay: d }} />
                <text x={b.x + b.w / 2} y={GROUND - 36} textAnchor="middle" className="hero-sign" style={{ transitionDelay: d }}>{b.name}</text>
              </g>
            );
          })}
          {lamps.map((x) => (
            <g key={x}>
              <path d={`M${x - 34} ${GROUND} L${x - 5} ${GROUND - 78} h10 L${x + 34} ${GROUND} Z`} className="hero-lamp-cone" />
              <ellipse cx={x} cy={GROUND + 4} rx="40" ry="7" className="hero-lamp-pool" />
              <rect x={x - 1.5} y={GROUND - 84} width="3" height="84" fill="#3a4470" />
              <rect x={x - 9} y={GROUND - 88} width="18" height="5" rx="2.5" fill="#4a5588" />
              <circle cx={x} cy={GROUND - 80} r="5" className="hero-lamp" />
            </g>
          ))}
          <rect x="0" y={GROUND} width={width} height="26" fill="#0a0e20" />
          <rect x="0" y={GROUND} width={width} height="1.5" fill="#39457a" />
          {haechi.map((h) => (
            <image key={h.file} href={`/haechi/${h.file}.png`} x={h.x} y={GROUND - h.h} width={h.w} height={h.h} className="hero-haechi" style={{ "--d": `${(h.seq * STEP).toFixed(2)}s` } as React.CSSProperties} />
          ))}
        </svg>
        ))}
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
          ["74%", "광화문 뒤 골목, 밤 10시 전에 닫는 가게"],
          ["1,067곳", "팀이 직접 조사한 가게"],
          ["0원", "예약할 때 내는 돈"],
        ].map(([n, t]) => (
          <div key={n} className="border-l border-white/10 px-3 py-6 text-center first:border-l-0 sm:py-8">
            <dt className="text-2xl font-extrabold tabular-nums text-[#ffc24d] sm:text-4xl">{n}</dt>
            <dd className="mx-auto mt-1 max-w-[16rem] text-xs font-medium leading-5 text-white/75 sm:text-base sm:leading-6">{t}</dd>
          </div>
        ))}
      </dl>
      <div aria-hidden="true" className="hero-fade" />
    </section>
  );
}
