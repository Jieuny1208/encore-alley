"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Haechi, HaechiCredit } from "@/components/haechi";
import { Icon } from "@/components/icons";
import { SiteFooter, SiteHeader, TabBar } from "@/components/site";
import { Alley, Gauge } from "@/components/ui";
import { chooseAlley, currentAlley, useLive, useRole } from "@/lib/client";
import { ALLEYS } from "@/lib/seed";

const STAGE = { live: "시범 골목", pilot: "시범 예정", next: "확대 후보" };
import type { AudienceView } from "@/lib/views";

const stats = [
  { v: "74%", k: "새문안로5길 외식업 중 22시 전에 닫는 곳", s: "팀 공개 영업시간 조사, 90곳, 2026.12.4." },
  { v: "80%", k: "인사동 외식업 중 22시 전에 닫는 곳", s: "팀 공개 영업시간 조사, 225곳, 2026.12.4." },
  { v: "48.4%", k: "축제 방문객 소비 가운데 식음료 비중", s: "한국관광공사, 2025" },
  { v: "8.6만 원", k: "광화문역 상권 21~24시 건당 결제액", s: "서울 열린데이터광장 추정매출-상권(OA-15572) 자체 집계" },
];

const diff = [
  { k: "돕는 가게", a: "이미 문을 연 가게", b: "문을 닫으려던 가게" },
  { k: "사장님", a: "손님이 올지 모른 채 먼저 연다", b: "예약이 조건만큼 모였을 때만 연다" },
  { k: "관객", a: "가 보니 닫았거나 줄이 길다", b: "확정된 가게만 간다. 안 맞으면 결제 없이 자동 취소" },
  { k: "골목", a: "한 곳만 열어 골목은 어둡다", b: "여러 곳이 함께 열 때만 확정되어 골목이 켜진다" },
  { k: "남는 것", a: "같은 손님을 나눠 갖는다", b: "골목의 밤 영업시간이 늘어난다" },
];

const steps = [
  { icon: "ticket", t: "관객이 결제예약", d: "공연 뒤에 갈 가게를 고르고 1인 5천 원을 걸어 둡니다. 골목이 확정되기 전에는 결제되지 않습니다." },
  { icon: "lock", t: "점주가 조건을 약정", d: "「나 포함 N곳이 열고 내 가게 예약이 X건이면 연다」를 정합니다. 조건은 다른 점주에게 공개되지 않습니다." },
  { icon: "bulb", t: "맞으면 골목 점등", d: "조건이 맞는 가게 묶음이 한꺼번에 확정되고, 그때 예약금이 결제됩니다. 안 맞으면 자동 취소됩니다." },
];

const roles = [
  { href: "/audience", icon: "ticket", t: "관객", d: "공연이 끝나도 갈 곳이 있는 밤", li: ["점등 게이지로 확정까지 남은 팀 수 확인", "점화 추천: 내 예약 한 건이 가게 몇 곳을 켜는지", "입장 QR, 예약금이 빠지는 식대 결제"], cta: "예약하러 가기" },
  { href: "/owner", icon: "store", t: "사장님", d: "손님이 확정된 밤에만 여는 연장영업", li: ["손익 카드: 예약 건수별 2시간 실수령", "약정 보드: 비공개 조건으로 묶음 확정", "문턱 완화 제안, 식대 청구와 정산"], cta: "약정하러 가기" },
  { href: "/gu", icon: "chart", t: "자치구", d: "문을 연 가게 수로 보는 야간경제", li: ["골목별 야간 영업률", "참여 전환율, 점포 확정률, 이행률", "예약 손님 식대"], cta: "대시보드 보기" },
];

export default function Home() {
  const { data } = useLive<AudienceView>("role=audience&cid=");
  const [role, choose] = useRole();
  const [alley, setAlley] = useState("gwanghwamun");
  useEffect(() => {
    const a = currentAlley();
    if (a && ALLEYS[a]) setAlley(a);
  }, []);
  return (
    <>
      <SiteHeader />
      <main className="pb-24 md:pb-0">
        {/* 첫 화면 */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-14 pt-10 sm:px-6 md:pt-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <label className="inline-flex items-center gap-2 rounded-full border border-line bg-panel py-1 pl-3 pr-1 text-xs font-medium text-glow2">
              <span className="h-1.5 w-1.5 rounded-full bg-glow" />
              <span className="shrink-0">골목 선택</span>
              <select
                aria-label="볼 골목 선택"
                value={alley}
                onChange={(e) => {
                  chooseAlley(e.target.value);
                  setAlley(e.target.value);
                  window.history.replaceState(null, "", "/");
                }}
                className="min-h-8 cursor-pointer rounded-full bg-panel2 px-2 text-xs font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-glow"
              >
                {Object.entries(ALLEYS).map(([id, a]) => (
                  <option key={id} value={id}>{a.district} {a.name} · {STAGE[a.stage]}</option>
                ))}
              </select>
            </label>
            <h1 className="mt-5 text-[2.5rem] font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              공연이 끝난 밤,
              <br />
              <span className="bg-gradient-to-r from-[#e8870a] to-[#b25500] bg-clip-text text-transparent">골목에 불을 켭니다</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-dim sm:text-lg">
              관객은 열린 가게를 모르고, 점주는 손님이 올지 몰라 문을 닫습니다. 앙코르 골목은 관객 예약과 점주 약정을 맞춰 그날 밤의 영업을 미리 확정합니다.
            </p>
            <div id="start" className="mt-8 scroll-mt-24">
              <p className="text-sm font-bold">어떤 분이신가요?</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {([
                  { r: "audience", href: "/audience", icon: "ticket", t: "관객이에요", d: "공연 뒤에 갈 가게를 예약합니다" },
                  { r: "owner", href: "/owner", icon: "store", t: "사장님이에요", d: "연장영업 조건을 약정합니다" },
                ] as const).map((c) => (
                  <Link key={c.r} href={c.href} onClick={() => choose(c.r)} className={`group flex items-center gap-4 rounded-2xl border bg-panel p-4 transition-colors hover:border-glow ${role === c.r ? "border-glow shadow-[0_8px_30px_rgba(247,165,28,0.18)]" : "border-line"}`}>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-glow/15 text-glow2"><Icon name={c.icon} size={24} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-extrabold">{c.t}</span>
                      <span className="block text-sm text-dim">{c.d}</span>
                    </span>
                    <Icon name="arrow" className="text-dim group-hover:text-glow2" />
                  </Link>
                ))}
              </div>
              <p className="mt-3 text-xs text-dim">
                {role ? `지난번에 ${role === "owner" ? "사장님" : "관객"}으로 들어오셨어요. 다른 쪽을 누르면 역할이 바뀝니다.` : "고른 역할에 맞는 메뉴만 보여 드립니다. 언제든 바꿀 수 있어요."}
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-line/80 bg-panel p-6 shadow-[0_24px_60px_rgba(21,27,48,0.12)]">
              <div className="mb-4 flex items-center justify-between text-xs text-dim">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ok" />실시간 · {ALLEYS[alley]?.name}</span>
                <span>{data ? `${data.event.venue} · ${data.event.endsAt} 종료` : ""}</span>
              </div>
              {data ? (
                <>
                  <Gauge need={data.gauge.need} have={data.gauge.have} total={data.gauge.total} phase={data.phase} litCount={data.gauge.litCount} />
                  <div className="mt-6"><Alley shops={data.shops} big /></div>
                </>
              ) : (
                <div className="h-56 animate-pulse rounded-2xl bg-panel2" />
              )}
              <div className="mt-4 flex items-end justify-between gap-4">
                <Link href="/demo" className="inline-flex items-center gap-1.5 pb-1 text-sm font-medium text-glow2 hover:underline">
                  관객과 사장님 화면을 나란히 체험하기 <Icon name="arrow" />
                </Link>
                <Haechi pose="idea" height={120} className="hidden sm:block" />
              </div>
            </div>
          </div>
        </section>

        {/* 숫자 */}
        <section className="border-y border-line/70 bg-panel/50">
          <div className="mx-auto grid w-full max-w-6xl gap-px px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.k} className="py-8 lg:px-6 lg:first:pl-0">
                <p className="text-4xl font-extrabold tracking-tight text-glow2">{s.v}</p>
                <p className="mt-2 text-sm font-medium leading-6">{s.k}</p>
                <p className="mt-1 text-[0.6875rem] leading-5 text-dim">{s.s}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 방식 */}
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">양쪽 조건이 맞을 때만 확정됩니다</h2>
          <p className="mt-3 max-w-2xl leading-7 text-dim">쿠폰과 예약 앱은 이미 문을 연 가게만 돕습니다. 앙코르 골목은 닫힐 가게의 영업을 성사시킵니다.</p>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t} className="rounded-2xl border border-line/80 bg-panel p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-glow/15 text-glow2"><Icon name={s.icon} size={22} /></span>
                  <span className="text-xs font-bold tracking-widest text-dim">STEP {i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{s.t}</h3>
                <p className="mt-2 text-sm leading-7 text-dim">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 차별점 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">열린 가게를 찾아 주는 앱이 아닙니다</h2>
          <p className="mt-3 max-w-2xl leading-7 text-dim">밤에 가게가 닫는 이유는 손님이 없어서가 아니라, 손님이 올지 알 수 없어서입니다. 앙코르 골목은 그 불확실성을 없앱니다.</p>
          <div className="mt-8 overflow-hidden rounded-2xl border border-line/80 bg-panel">
            <div className="grid grid-cols-[0.8fr_1fr_1.15fr] border-b border-line bg-panel2 text-xs font-bold text-dim sm:text-sm">
              <div className="p-3 sm:p-4" />
              <div className="p-3 sm:p-4">기존 예약·쿠폰 앱</div>
              <div className="bg-glow/15 p-3 text-glow2 sm:p-4">앙코르 골목</div>
            </div>
            {diff.map((d) => (
              <div key={d.k} className="grid grid-cols-[0.8fr_1fr_1.15fr] border-b border-line/70 text-xs leading-5 last:border-0 sm:text-sm sm:leading-6">
                <div className="p-3 font-bold sm:p-4">{d.k}</div>
                <div className="p-3 text-dim sm:p-4">{d.a}</div>
                <div className="bg-glow/[0.07] p-3 font-medium sm:p-4">{d.b}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 대상별 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">누가 쓰나요</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {roles.map((r) => (
              <Link key={r.href} href={r.href} onClick={() => r.href !== "/gu" && choose(r.href === "/owner" ? "owner" : "audience")} className="group flex flex-col rounded-2xl border border-line/80 bg-panel p-6 transition-colors hover:border-glow/50">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-panel2 text-glow2"><Icon name={r.icon} size={22} /></span>
                <h3 className="mt-5 text-xl font-extrabold">{r.t}</h3>
                <p className="mt-1 text-sm text-dim">{r.d}</p>
                <ul className="mt-5 flex flex-col gap-2.5 text-sm leading-6">
                  {r.li.map((l) => (
                    <li key={l} className="flex gap-2"><Icon name="check" className="mt-1 text-ok" />{l}</li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-1.5 pt-2 text-sm font-bold text-glow2 group-hover:underline">{r.cta} <Icon name="arrow" /></span>
              </Link>
            ))}
          </div>
        </section>

        {/* 팀 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="flex flex-col items-center gap-6 rounded-3xl border border-line/80 bg-gradient-to-br from-panel to-panel2 p-8 text-center md:flex-row md:text-left">
            <Haechi pose="basic" height={130} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-widest text-dim">TEAM</p>
              <h2 className="mt-1 text-2xl font-extrabold">해치 24시</h2>
              <p className="mt-2 leading-7 text-dim">2026 서울 야간경제 활성화 해커톤 · 01 골목 연결<br />서울 열린데이터광장의 상권·문화행사·실시간 인구 데이터로 만들었습니다.</p>
              <HaechiCredit className="mt-3" />
            </div>
            <Link href="/sources" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line bg-night/40 px-4 text-sm font-medium hover:border-dim/60">데이터 출처 <Icon name="arrow" /></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
      <TabBar />
    </>
  );
}
