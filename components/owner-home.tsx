"use client";
import Link from "next/link";
import { HaechiCredit, HaechiGuide } from "@/components/haechi";
import { Icon } from "@/components/icons";
import { CARD, netIncome } from "@/lib/engine";
import { man } from "@/lib/client";

// 사장님이 보는 홈. 관객용 첫 화면(예약으로 불 켜기) 대신, 열면 얼마 남는지와 내는 돈부터 보여 준다
const ROWS = [1, 2, 3, 4].map((t) => ({ t, v: netIncome(t) }));
const TOP = Math.max(...ROWS.map((r) => r.v));
const EMPTY = netIncome(0);

const steps = [
  ["1", "조건을 정합니다", "몇 팀이 모이면 열지, 몇 팀까지 받을지 고릅니다."],
  ["2", "예약이 모입니다", "조건이 맞으면 이웃 가게와 함께 확정됩니다."],
  ["3", "확정된 밤만 엽니다", "식사 뒤 식대를 청구하고 정산을 받습니다."],
];

const costs = [
  { t: "안 모인 밤은 0원", d: "확정되지 않으면 평소처럼 닫습니다. 인건비도 수수료도 나가지 않습니다." },
  { t: "시범 기간 수수료 0%", d: "돈보다 먼저, 골목이 스스로 돌아가는지 확인합니다." },
  { t: "그 뒤에도 최대 5%", d: "플랫폼 2%에 결제대행 실비 약 3%(가정). 손님이 앱으로 낸 식대에만 붙습니다." },
];

export function OwnerHome({ alleyName, onAudience }: { alleyName: string; onAudience: () => void }) {
  return (
    <>
      <section className="night-hero night-vars is-lit relative overflow-hidden text-white">
        <div aria-hidden="true" className="night-hero-glow pointer-events-none absolute inset-x-0 bottom-0 h-2/3" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:pb-20 md:pt-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-bold tracking-wide text-[#ffd58a]">
              <span className="hero-dot h-1.5 w-1.5 rounded-full bg-[#ffb93d]" />
              사장님 홈 · {alleyName}
            </p>
            <h1 className="mt-5 text-[2.25rem] font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              <span className="block text-white/90">손님이 모인 밤에만,</span>
              <span className="hero-title lamp-on block">문을 엽니다</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
              몇 팀이 모이면 밤 12시까지 열지 사장님이 정합니다. 안 모인 밤은 평소처럼 닫고, 내는 돈도 없습니다.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/owner" className="hero-cta inline-flex min-h-14 items-center gap-2 rounded-full bg-[#ffb019] px-7 text-lg font-extrabold text-[#1a1200]">
                내 가게 조건 정하기 <Icon name="arrow" />
              </Link>
              <Link href="/join" className="inline-flex min-h-14 items-center rounded-full border border-white/25 px-6 text-base font-bold text-white hover:border-white/50">우리 골목 신청하기</Link>
            </div>
            <p className="mt-5 text-sm text-white/60">
              손님으로 둘러보는 중이신가요?{" "}
              <button type="button" onClick={onAudience} className="font-bold text-[#ffd58a] underline-offset-4 hover:underline">관객 화면으로 바꾸기</button>
            </p>
          </div>

          {/* 손익: 예약 팀 수에 따라 2시간 더 열면 얼마 남는지 */}
          <div className="rounded-3xl border border-white/12 bg-white/[0.06] p-6 backdrop-blur-sm sm:p-7">
            <p className="text-xs font-bold tracking-[0.14em] text-[#ffd58a]">손익 카드</p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">2시간 더 열면 얼마 남을까요?</h2>
            <ul className="mt-5 space-y-2.5">
              <li className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
                <span className="min-w-0 text-sm leading-5 text-white/70"><b className="block text-[0.9375rem] text-white">조건 없이 열었는데 손님이 없으면</b>인건비와 공과금만 나갑니다</span>
                <b className="shrink-0 text-lg font-extrabold text-[#ff8f8f]">{man(EMPTY)}</b>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffb019]/40 bg-[#ffb019]/10 px-4 py-3">
                <span className="min-w-0 text-sm leading-5 text-white/70"><b className="block text-[0.9375rem] text-white">앙코르 골목: 안 모인 밤</b>열지 않으니 나가는 돈이 없습니다</span>
                <b className="shrink-0 text-lg font-extrabold text-[#ffd27a]">0원</b>
              </li>
            </ul>
            <ul className="mt-4 space-y-2">
              {ROWS.map((r) => (
                <li key={r.t} className="grid grid-cols-[3.25rem_1fr_5.5rem] items-center gap-3 text-sm">
                  <span className="font-bold text-white/85">{r.t}팀</span>
                  <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-white/10">
                    <span className="block h-full rounded-full bg-gradient-to-r from-[#ffb019] to-[#ff7a3d]" style={{ width: `${Math.max(4, (r.v / TOP) * 100)}%` }} />
                  </span>
                  <b className="text-right font-extrabold text-[#ffd27a]">{man(r.v)}</b>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-white/10 pt-3 text-xs leading-5 text-white/55">
              예시 가게 기준 가정입니다. 한 팀 결제액 {CARD.ticket.toLocaleString("ko-KR")}원(광화문역 상권 21~24시 추정매출), 원가율 {CARD.costRate * 100}%, 수수료 최대 {CARD.feeRate * 100}%, 인건비 {(CARD.labor / 10000).toFixed(1)}만 원, 공과금 {(CARD.utility / 10000).toFixed(1)}만 원. 내 가게 숫자는 사장님 화면에서 바로 계산됩니다.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="사장님 안내" className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
        <HaechiGuide pose="idea" height={168} title={<h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">사장님은 세 가지만 하시면 됩니다</h2>}>
          <ol className="mt-3 grid gap-3 text-sm leading-6 sm:grid-cols-3">
            {steps.map(([n, t, d]) => (
              <li key={n} className="rounded-2xl bg-panel2 p-3.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-glow text-xs font-extrabold text-[#1a1200]">{n}</span>
                <b className="mt-2 block text-[0.9375rem]">{t}</b>
                <span className="text-dim">{d}</span>
              </li>
            ))}
          </ol>
          <HaechiCredit className="mt-3" />
        </HaechiGuide>
      </section>

      <section aria-label="사장님이 내는 돈" className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
        <div className="rounded-3xl border border-line/80 bg-panel p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-glow2">사장님이 내는 돈</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">사장님이 먼저 벌어야 우리도 법니다</h2>
            </div>
            <Link href="/business" className="inline-flex items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">사업 모델 자세히 보기 <Icon name="arrow" /></Link>
          </div>
          <ul className="mt-5 grid gap-3 md:grid-cols-3">
            {costs.map((c) => (
              <li key={c.t} className="rounded-2xl bg-panel2 p-4">
                <b className="block text-base font-extrabold">{c.t}</b>
                <span className="mt-1 block text-sm leading-6 text-dim">{c.d}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
