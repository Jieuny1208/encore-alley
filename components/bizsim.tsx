"use client";
import { useState } from "react";

// 기획안 7장의 규모 산식: 골목 × 연 운영 밤 × 참여 점포 × 점포 확정률 × 이행률 × 점포당 하룻밤 예약 식대
const PLAN = { alleys: 150, nights: 50, shops: 20, confirm: 60, show: 90, ticket: 17.2 };
const PRESETS: { t: string; d: string; v: typeof PLAN }[] = [
  { t: "기획안 기준", d: "150골목, 2029년 목표", v: PLAN },
  { t: "참여 절반", d: "골목당 10곳만 참여", v: { ...PLAN, shops: 10 } },
  { t: "낮은 단가", d: "서울 평균 건당 5.1만 원", v: { ...PLAN, ticket: 10.2 } },
  { t: "2027년 시범", d: "광화문·종로 10골목", v: { ...PLAN, alleys: 10 } },
];
// 사장님에게 받는 플랫폼 수수료 기본값 2%(가정). 결제 약 3%는 결제대행사 몫이라 수입에서 뺀다.
// 모자라는 운영비는 사장님이 아닌 곳(주최자 연계, 브랜드 협찬, 자치구 대시보드)에서 받는다. 금액은 모두 가정이다.
// 연 운영비 기본값 3억 원은 2027년 시드 유치 목표액을 1년 운영비로 본 가정이다.
const FIXED = 1200; // 자치구 대시보드 연 이용료(만 원, 계획가)

const eok = (manwon: number) => {
  const v = manwon / 10000;
  return v >= 100 ? `${Math.round(v).toLocaleString("ko-KR")}억 원` : v >= 1 ? `${v.toFixed(1)}억 원` : `${Math.round(manwon).toLocaleString("ko-KR")}만 원`;
};

/** 수익 시뮬레이터: 가설을 직접 바꿔 보며 연 거래액과 수수료 수입을 다시 계산한다 */
export function BizSim() {
  const [v, setV] = useState(PLAN);
  const [gu, setGu] = useState(0);
  const [rate, setRate] = useState(2); // 사장님에게 받는 플랫폼 수수료율(%)
  const [org, setOrg] = useState(3); // 공연·팝업 주최자 연계 이용료(골목밤당 만 원)
  const [spon, setSpon] = useState(2); // 브랜드 협찬(골목밤당 만 원)
  const [cost, setCost] = useState(3); // 연 운영비(억 원)
  const rows = [
    { k: "alleys", t: "운영 골목", unit: "곳", min: 2, max: 300, step: 1 },
    { k: "nights", t: "골목당 연 운영 밤", unit: "밤", min: 8, max: 150, step: 1 },
    { k: "shops", t: "골목당 참여 점포", unit: "곳", min: 3, max: 30, step: 1 },
    { k: "confirm", t: "점포 확정률", unit: "%", min: 10, max: 100, step: 5 },
    { k: "show", t: "이행률", unit: "%", min: 50, max: 100, step: 5 },
    { k: "ticket", t: "점포당 하룻밤 예약 식대", unit: "만 원", min: 5, max: 35, step: 0.1 },
  ] as const;
  const gmv = v.alleys * v.nights * v.shops * (v.confirm / 100) * (v.show / 100) * v.ticket; // 만 원
  const fee = gmv * (rate / 100);
  const dash = gu * FIXED;
  const nightsAll = v.alleys * v.nights; // 운영하는 골목밤
  const orgFee = nightsAll * org;
  const sponFee = nightsAll * spon;
  const others = orgFee + sponFee + dash; // 사장님이 아닌 곳에서 받는 돈
  const total = fee + others;
  // 손익분기: 지금 조건에서 운영비를 회수하려면 골목이 몇 곳 필요한가 (자치구 대시보드는 골목 수와 무관한 고정 수입)
  const perAlley = v.alleys > 0 ? (fee + orgFee + sponFee) / v.alleys : 0;
  const gap = cost * 10000 - dash;
  const breakEven = gap <= 0 ? 0 : perAlley > 0 ? Math.ceil(gap / perAlley) : null;
  const profit = total - cost * 10000;
  const share = total > 0 ? Math.round((others / total) * 100) : 0;
  const same = (p: typeof PLAN) => rows.every((r) => p[r.k] === v[r.k]);
  return (
    <div className="rounded-2xl border border-line/80 bg-panel p-6 shadow-[0_1px_2px_rgba(21,27,48,0.05)]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight">운영사 수익 시뮬레이터</h3>
          <p className="mt-1 text-sm text-dim">우리 팀이 버는 돈입니다. 사장님 손익은 사장님 화면에서 계산합니다.</p>
        </div>
        <div role="group" aria-label="미리 맞춘 조건" className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.t} type="button" title={p.d} aria-pressed={same(p.v)} onClick={() => setV(p.v)} className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm ${same(p.v) ? "border-ink bg-ink font-bold text-white" : "border-line bg-panel text-dim hover:text-ink"}`}>{p.t}</button>
          ))}
        </div>
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {rows.map((r) => (
            <label key={r.k} className="block text-sm">
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-dim">{r.t}</span>
                <span className="font-bold tabular-nums">{r.k === "ticket" ? v[r.k].toFixed(1) : v[r.k]}{r.unit === "%" ? "%" : ` ${r.unit}`}</span>
              </span>
              <input type="range" min={r.min} max={r.max} step={r.step} value={v[r.k]} onChange={(e) => setV({ ...v, [r.k]: Number(e.target.value) })} className="mt-1 w-full" />
            </label>
          ))}
          <label className="block text-sm sm:col-span-2">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-dim">대시보드를 쓰는 자치구 <span className="text-xs">(연 1,200만 원, 계획가)</span></span>
              <span className="font-bold tabular-nums">{gu} 곳</span>
            </span>
            <input type="range" min={0} max={25} step={1} value={gu} onChange={(e) => setGu(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-sm">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-dim">사장님 플랫폼 수수료율 <span className="text-xs">(가정)</span></span>
              <span className="font-bold tabular-nums">{rate}%</span>
            </span>
            <input type="range" min={0} max={5} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-sm">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-dim">주최자 연계 이용료 <span className="text-xs">(골목밤당, 가정)</span></span>
              <span className="font-bold tabular-nums">{org}만 원</span>
            </span>
            <input type="range" min={0} max={10} step={0.5} value={org} onChange={(e) => setOrg(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-sm">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-dim">브랜드 협찬 <span className="text-xs">(골목밤당, 가정)</span></span>
              <span className="font-bold tabular-nums">{spon}만 원</span>
            </span>
            <input type="range" min={0} max={10} step={0.5} value={spon} onChange={(e) => setSpon(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-sm">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-dim">연 운영비 <span className="text-xs">(가정)</span></span>
              <span className="font-bold tabular-nums">{cost}억 원</span>
            </span>
            <input type="range" min={1} max={20} step={0.5} value={cost} onChange={(e) => setCost(Number(e.target.value))} className="mt-1 w-full" />
          </label>
        </div>
        <div className="rounded-2xl bg-[#121831] p-6 text-white" aria-live="polite">
          <p className="text-xs font-medium text-white/60">연 거래액 (앱으로 결제된 예약 식대)</p>
          <p className="mt-1 text-[2rem] font-extrabold tracking-tight tabular-nums">{eok(gmv)}</p>
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/15 pt-5">
            <div>
              <p className="text-xs font-medium text-white/60">사장님 수수료 {rate}%</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-[#ffd98a]">{eok(fee)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-white/60">주최자 연계</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-[#ffd98a]">{eok(orgFee)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-white/60">브랜드 협찬</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-[#ffd98a]">{eok(sponFee)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-white/60">자치구 대시보드</p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-[#ffd98a]">{eok(dash)}</p>
            </div>
          </div>
          <p className="mt-5 text-sm font-bold">연 수입 합계 <span className="ml-1 text-[#ffd98a] tabular-nums">{eok(total)}</span></p>
          <p className="mt-1 text-xs text-white/60">이 가운데 사장님이 아닌 곳에서 받는 돈 {share}%</p>
          <div className="mt-4 rounded-xl bg-white/[0.08] p-3">
            <p className="text-xs font-medium text-white/60">운영비 {cost}억 원을 빼면</p>
            <p className={`mt-0.5 text-lg font-extrabold tabular-nums ${profit >= 0 ? "text-[#7dffb0]" : "text-[#ff9c9c]"}`}>{profit >= 0 ? "+" : "−"}{eok(Math.abs(profit))}</p>
            <p className="mt-1 text-sm font-bold">손익분기 <span className="text-[#ffd98a]">{breakEven === null ? "수입이 0원이라 회수 불가" : breakEven === 0 ? "대시보드 이용료만으로 회수" : `골목 약 ${breakEven.toLocaleString("ko-KR")}곳`}</span></p>
          </div>
          <p className="mt-3 text-xs leading-5 text-white/55">운영하는 골목밤 {(v.alleys * v.nights).toLocaleString("ko-KR")}개 · 문을 여는 점포 {(Math.round(v.alleys * v.nights * v.shops * (v.confirm / 100))).toLocaleString("ko-KR")}곳(연인원)</p>
        </div>
      </div>
      <p className="mt-5 text-xs leading-5 text-dim">산식: 골목 × 연 운영 밤 × 참여 점포 × 확정률 × 이행률 × 점포당 예약 식대. 기본값은 예선 기획안의 가설이며 실측값이 아닙니다. 17.2만 원은 예약 2팀 × 광화문역 상권 건당 결제액 8.6만 원입니다. 사장님이 내는 최대 5% 가운데 결제 약 3%는 결제대행사 몫이라 수입에 넣지 않았습니다. 주최자 연계 이용료와 브랜드 협찬은 금액이 가정이며 아직 맺은 계약이 없습니다. 연 운영비 기본값 3억 원은 2027년 시드 유치 목표액을 1년 운영비로 본 가정입니다.</p>
    </div>
  );
}
