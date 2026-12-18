"use client";
import { NightHero } from "@/components/hero";
import { TicketMockButton } from "@/components/ticket";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Haechi, HaechiCredit, HaechiGuide } from "@/components/haechi";
import { useEvents } from "@/components/nearby";
import { BizSim } from "@/components/bizsim";
import { OwnerHome } from "@/components/owner-home";
import { PlatformRevenue } from "@/components/platform";
import { Icon } from "@/components/icons";
import { SiteFooter, SiteHeader, TabBar } from "@/components/site";
import { ChatHelper } from "@/components/chat";
import { Alley, Gauge, Qr, Tag } from "@/components/ui";
import { chooseAlley, currentAlley, man, useLive, useRole } from "@/lib/client";
import { FLOOR_TICKET, incomeBoth } from "@/lib/engine";
import { ALLEYS, STAGE } from "@/lib/seed";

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
  { icon: "ticket", t: "관객이 0원으로 예약", d: "공연 뒤에 갈 가게와 인원만 고릅니다. 카드 등록도 예약금도 없습니다." },
  { icon: "lock", t: "점주가 조건을 약정", d: "「나 포함 N곳이 열고 내 가게 예약이 X건이면 연다」를 정합니다. 조건은 다른 점주에게 공개되지 않습니다." },
  { icon: "bulb", t: "맞으면 골목 점등", d: "조건이 맞는 가게 묶음이 한꺼번에 확정됩니다. 안 맞으면 예약은 자동으로 취소됩니다." },
];

const roles = [
  { href: "/audience", icon: "ticket", t: "관객", d: "공연이 끝나도 갈 곳이 있는 밤", li: ["점등 게이지로 확정까지 남은 팀 수 확인", "점화 추천: 내 예약 한 건이 가게 몇 곳을 켜는지", "입장 QR, 식사 뒤에 내는 식대 결제"], cta: "예약하러 가기" },
  { href: "/owner", icon: "store", t: "사장님", d: "손님이 확정된 밤에만 여는 연장영업", li: ["손익 카드: 예약 건수별 2시간 실수령", "약정 보드: 비공개 조건으로 묶음 확정", "문턱 완화 제안, 식대 청구와 정산"], cta: "약정하러 가기" },
  { href: "/gu", icon: "chart", t: "자치구", d: "문을 연 가게 수로 보는 야간경제", li: ["골목별 야간 영업률", "참여 전환율, 점포 확정률, 이행률", "예약 손님 식대"], cta: "대시보드 보기" },
];

// 사업화 구역. 수치는 예선 기획안 7장의 것이며, 가정·가설은 화면에 그대로 밝힌다.
const income = [
  { icon: "store", who: "사장님", v: "예약 식대의 최대 5%", d: "플랫폼 2% + 결제대행 실비 약 3%. 골목이 확정된 밤에, 앱으로 결제된 예약 식대에만 냅니다. 확정되지 않으면 비용이 없습니다.", s: "요율은 가정 · 플랫폼 2%는 배달앱 중개 수수료 2.0~7.8% 범위의 맨 아래" },
  { icon: "play", who: "공연·팝업 주최자", v: "골목밤당 3만 원", d: "공연이 끝난 뒤 갈 곳을 관객에게 안내하는 예약 페이지와 티켓 인증 혜택을 주최자 이름으로 엽니다. 관객이 공연 뒤에도 근처에 머무는 것이 주최자의 성과가 됩니다.", s: "금액은 가정 · 협력 희망 단계 · 아직 맺은 계약은 없음" },
  { icon: "bulb", who: "브랜드 협찬", v: "골목밤당 2만 원", d: "음료·카드사 같은 브랜드가 그날 밤 골목의 웰컴 음료나 혜택을 후원합니다. 사장님 부담 없이 티켓 손님 혜택이 늘어납니다.", s: "금액은 가정 · 협력 희망 단계 · 아직 맺은 계약은 없음" },
  { icon: "chart", who: "자치구", v: "연 1,200만 원", d: "골목별 야간 영업률, 참여 전환율, 확정률, 이행률을 보는 대시보드 이용료입니다.", s: "계획가 · 지자체 관광분석 솔루션 2,000만~5,000만 원(KT)보다 낮게 책정" },
  { icon: "ticket", who: "티켓 예매사", v: "패키지 수수료 배분", d: "예매 완료 화면과 공연 당일 알림에 점등 게이지를 띄우고, 공연과 식사를 묶은 패키지를 함께 팝니다.", s: "협력 희망 단계 · 아직 맺은 계약은 없음" },
];
// 사장님에게 돌아가는 것. 멘토 피드백: 사장님이 왜 참여하는지가 사업 모델의 맨 앞에 와야 한다
const benefits = [
  { t: "손님이 확정된 밤에만 엽니다", d: "정한 팀 수가 모이지 않으면 열지 않습니다. 그때는 비용도 0원입니다." },
  { t: "할인을 강요하지 않습니다", d: "티켓 손님 혜택은 식대 할인이 아니라 웰컴 음료처럼 사장님이 고르는 서비스입니다." },
  { t: "노쇼는 기록으로 막습니다", d: "오지 않은 예약은 계정에 남습니다. 2번째는 경고, 3번째부터는 보증금을 걸어야 예약할 수 있습니다. 확정 뒤 취소는 공연 시작 전까지만 받고, 사장님에게 바로 알립니다. 시연은 기기별 기록이고, 본 운영은 휴대폰 본인 확인 계정에 기록합니다(계획)." },
];
// 유료 전환 기준. 숫자는 시범 운영 계획의 목표치(확정률 60%, 이행률 90%)를 그대로 쓴 가정이다
const paidWhen = [
  { t: "시범 기간은 0%", d: "돈보다 먼저, 골목이 스스로 돌아가는지 확인합니다." },
  { t: "기준을 넘긴 골목부터", d: "본 시범 4주 동안 점포 확정률 60%, 이행률 90%를 넘긴 골목부터 받습니다." },
  { t: "사장님 부담은 최대 5%", d: "결제대행 실비 약 3%에 플랫폼 2%만 더합니다. 모자라는 운영비는 주최자·협찬·자치구에서 받습니다. 아래에서 직접 바꿔 볼 수 있습니다." },
];
const scale = [
  { v: "4.6조 원", k: "서울 외식업 21~24시 연간 결제액", s: "서울 열린데이터광장 추정매출 2025, 자체 집계" },
  { v: "약 140억 원", k: "150골목 운영 때 연 거래액 (연 수입 약 6.5억 원)", s: "가설: 연 50밤 × 20곳 × 확정률 60% × 이행률 90% × 17.2만 원 · 수입은 점주 2% 2.8억 + 주최자 2.3억 + 협찬 1.5억(가정)" },
  { v: "46억 원", k: "가장 보수적으로 잡은 연 거래액", s: "단기 공연만 + 서울 평균 단가 5.1만 원 적용" },
];
const road = [
  { y: "2027", t: "광화문·종로 10골목", d: "1~2월 12곳 수기 운영, 6월 4주 본 시범(무상). 서울시·SBA 시정 PoC 연계 추진, 하반기 시드 3억 원 유치 목표(가정)" },
  { y: "2028", t: "DDP·한강·잠실·성수", d: "행사장 배후 골목으로 확대. 흑자 전환 목표(가정)" },
  { y: "2029", t: "다른 지자체", d: "공연장·경기장을 가진 도시로 확산. 식사와 2차를 묶는 골목 연합 패스" },
];

// 서비스 소개: 광화문 시범 골목을 예로 든 이야기
const about = {
  now: [
    ["밤 10시", "세종문화회관 공연이 끝나고 관객이 한꺼번에 나옵니다(대극장 3,022석)."],
    ["그런데", "뒤 골목 가게 넷 중 셋은 이미 문을 닫았습니다(22시 전 종료 74%)."],
    ["그래서", "관객은 곧장 집으로 가고, 골목은 어둡고, 사장님은 벌 수 있던 두 시간을 놓칩니다."],
  ],
  then: [
    ["공연 전", "관객이 공연 뒤에 갈 가게를 골라 예약합니다. 예약할 때 내는 돈은 없습니다."],
    ["사장님은", "「예약이 2건 모이고 옆 가게 2곳도 같이 열면 연다」처럼 조건을 정해 둡니다."],
    ["조건이 맞으면", "공연 전날 저녁에 확정됩니다. 그날 밤 10시부터 12시까지 가게 여러 곳이 함께 문을 엽니다. 안 맞으면 결제 없이 자동 취소됩니다."],
  ],
};

const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-glow2"><span className="h-px w-6 bg-glow" />{children}</p>
);

const policy = [
  { k: "서울시 야간경제 비전", t: "24시간 활력경제도시 서울", d: "밤 시간대의 체류와 소비를 늘리는 것이 목표입니다. 앙코르 골목은 공연이 끝나는 21시부터 자정까지, 바로 그 시간대의 예약 매출을 만듭니다." },
  { k: "거점", t: "4대 랜드마크 · 광화문", d: "시범 골목인 새문안로5길은 광화문 거점의 바로 뒤 골목입니다. 거점에서 열린 행사의 관객이 흩어지지 않고 배후 골목으로 이어지게 합니다." },
  { k: "야간 행사", t: "서울 달빛야장", d: "야장은 행사가 열리는 자리와 날에만 밤을 밝힙니다. 앙코르 골목은 야장이 끝난 뒤와 야장이 없는 골목에서, 원래 있던 가게가 문을 열게 합니다." },
  { k: "제도", t: "야간경제 상생특구 · 기본조례", d: "특구로 지정된 골목에서 실제로 몇 곳이 밤에 열었는지 재는 도구가 됩니다. 확정률·이행률·야간 영업률이 그대로 성과 자료로 남습니다." },
];
const proposals = [
  { t: "성과지표에 「골목별 야간 영업률」 추가", d: "행사 횟수와 방문객 수만이 아니라, 그 밤에 골목 가게가 몇 곳 열었는지를 함께 잽니다." },
  { t: "서울시 주최 행사 안내에 연장영업 현황 게시", d: "행사 안내 화면에서 배후 골목의 「오늘 밤 확정된 가게」를 바로 볼 수 있게 합니다." },
  { t: "점포 영업시간을 열린데이터 표준 항목으로", d: "지금은 영업시간 공공 자료가 없어 팀이 직접 조사했습니다. 표준 항목이 되면 모든 골목을 같은 기준으로 볼 수 있습니다." },
  { t: "예약 데이터를 심야 귀갓길 교통에 활용", d: "어느 골목에 몇 명이 자정까지 머무는지가 공연 전날 저녁에 정해집니다. 이 값을 올빼미버스·지하철 막차·따릉이 배치의 참고 자료로 제공합니다." },
  { t: "연장영업 가게를 소상공인 지원과 연계", d: "밤에 문을 더 여는 부담을 사장님 혼자 지지 않도록, 연장영업에 참여한 가게를 서울시 소상공인 지원 사업의 대상으로 잇는 방안입니다. 참여 기록(확정·이행 횟수)이 그 근거 자료가 됩니다." },
];

// 긴 설명은 홈에 잇지 않고 메뉴마다 따로 된 페이지로 둔다: /about · /how · /business · /policy
const TABS = [
  { id: "about", t: "서비스 소개", s: "무엇을 하는 서비스인가" },
  { id: "how", t: "작동 방식", s: "어떻게 확정되나" },
  { id: "business", t: "사업 모델", s: "누가 얼마를 내나" },
  { id: "policy", t: "정책 연계", s: "서울시 정책과 닿는 곳" },
] as const;
type TabId = (typeof TABS)[number]["id"];
export type LandingView = "home" | TabId;

/** 홈과 안내 페이지 네 곳. view 에 따라 그 페이지의 내용만 그린다 */
export function Landing({ view = "home" }: { view?: LandingView }) {
  const home = view === "home";
  const router = useRouter();
  // 예전 주소(/#about 등)로 들어오면 그 페이지로 보낸다
  useEffect(() => {
    if (!home) return;
    const id = window.location.hash.slice(1);
    if (TABS.some((x) => x.id === id)) router.replace("/" + id);
  }, [home, router]);
  const nextTab = (to: TabId, pad: string) => (
    <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${pad}`}>
      <Link href={"/" + to} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-glow/60 bg-glow/10 px-5 text-sm font-extrabold text-glow2 hover:bg-glow/20">
        다음 · {TABS.find((x) => x.id === to)?.t} 보기 <Icon name="arrow" />
      </Link>
    </div>
  );
  const cur = TABS.find((x) => x.id === view);
  const { data } = useLive<AudienceView>("role=audience&cid=");
  const [role, choose] = useRole();
  const [alley, setAlley] = useState("gwanghwamun");
  const [origin, setOrigin] = useState("");
  const events = useEvents();
  const pick = (id: string) => {
    chooseAlley(id);
    setAlley(id);
    window.history.replaceState(null, "", "/");
  };
  const info = ALLEYS[alley];
  const near = events?.totals?.[alley]?.all ?? events?.byAlley?.[alley]?.length;
  useEffect(() => {
    const a = currentAlley();
    if (a && ALLEYS[a]) setAlley(a);
    setOrigin(window.location.origin);
  }, []);
  return (
    <>
      <SiteHeader night />
      <main className="pb-24 md:pb-0">
        {home && (<>
        {role === "owner" ? <OwnerHome alleyName={`${info.district} ${info.name}`} onAudience={() => choose("audience")} /> : (<div className="home-aud">
        <NightHero />
        {/* 티켓 인증 혜택: 공연·전시를 보고 나온 사람을 예약 화면으로 */}
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <Link href="/audience?ticket=1" onClick={() => choose("audience")} className="ticket-banner group flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-base font-extrabold leading-6 sm:text-lg">🎭 오늘 공연 보고 오셨나요?</span>
              <span className="mt-0.5 block text-sm leading-5 text-dim">티켓을 인증하면 가게가 고른 서비스를 받아요</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-glow px-4 py-2 text-sm font-extrabold text-[#151b30]">티켓 인증 <Icon name="arrow" /></span>
          </Link>
        </div>
        </div>)}
        {/* 지금 골목 상태와 역할 선택 */}
        <section className="relative">
        <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-12 pt-12 sm:px-6 md:pt-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <label className="inline-flex items-center gap-2 rounded-full border border-line bg-panel py-1 pl-3 pr-1 text-xs font-medium text-glow2">
              <span className="h-1.5 w-1.5 rounded-full bg-glow" />
              <span className="shrink-0">골목 선택</span>
              <select
                aria-label="볼 골목 선택"
                value={alley}
                onChange={(e) => pick(e.target.value)}
                className="min-h-8 cursor-pointer rounded-full bg-panel2 px-2 text-xs font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-glow"
              >
                {Object.entries(ALLEYS).map(([id, a]) => (
                  <option key={id} value={id}>{a.district} {a.name} · {STAGE[a.stage]}</option>
                ))}
              </select>
            </label>
            <h2 className="mt-5 text-3xl font-extrabold leading-[1.2] tracking-tight sm:text-4xl">
              오늘 밤,
              <br />
              <span className="bg-gradient-to-r from-[#e8870a] to-[#b25500] bg-clip-text text-transparent">{role === "owner" ? "우리 골목은 열릴까요?" : "어느 골목을 켤까요?"}</span>
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-dim sm:text-lg">
              {role === "owner" ? <>지금 들어온 예약과 가게 약정으로 본 <b className="font-bold text-ink">{info.name}</b>의 오늘 밤입니다. 남은 팀 수가 0이 되면 약정한 가게가 함께 엽니다.</> : <><b className="font-bold text-ink">앙코르 골목</b>은 공연이 끝난 뒤 가고 싶은 가게를 예약하면, 일찍 닫던 그 가게가 오늘 밤 문을 여는 서비스입니다.</>}
            </p>
            <Link href={role === "owner" ? "/how" : "/about"} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">{role === "owner" ? "어떻게 확정되는지 보기" : "어떤 서비스인지 1분 만에 보기"} <Icon name="arrow" /></Link>
            <div id="start" className="mt-8 scroll-mt-24">
              <p className="text-sm font-bold">어떤 분이신가요?</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {([
                  { r: "audience", href: "/audience", icon: "ticket", t: "관객이에요", d: "오늘 밤 갈 가게를 고릅니다" },
                  { r: "owner", href: "/owner", icon: "store", t: "사장님이에요", d: "몇 팀이 모이면 열지 정합니다" },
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
              <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-dim">
                <span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="inline-flex items-center gap-1.5 font-bold text-ink"><span className="pulse-glow h-2 w-2 rounded-full bg-ok" />{info.district} {info.name}</span><Tag tone={info.stage === "live" ? "ok" : "dim"}>{STAGE[info.stage]}</Tag></span>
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
              <div className="mt-5 flex items-center justify-between gap-4 border-t border-line/70 pt-4">
                <p className="text-xs leading-5 text-dim">가게 이름은 실제 가게(제휴 전), 불이 켜지는 조건은 시연용 가정입니다.</p>
                <Link href="/demo" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">
                  두 화면 나란히 체험 <Icon name="arrow" />
                </Link>
              </div>
            </div>
          </div>
        </div>
        </section>

        {role !== "owner" && (<div className="home-aud pb-10">
        {/* 해치 안내: 처음 온 사람이 무엇을 누르면 되는지 */}
        <section aria-label="처음 오셨나요" className="mx-auto w-full max-w-6xl px-4 pt-2 sm:px-6">
          <HaechiGuide pose="idea" height={168} title={<h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">처음이세요? 세 가지만 보면 됩니다</h2>}>
            <ol className="mt-3 grid gap-3 text-sm leading-6 sm:grid-cols-3">
              {[
                ["1", "관객이 예약합니다", "공연이 끝나고 갈 가게를 미리 고릅니다."],
                ["2", "가게가 약속합니다", "몇 팀이 모이면 밤 12시까지 열지 정합니다."],
                ["3", "골목에 불이 켜집니다", "모이면 확정, 안 모이면 0원입니다."],
              ].map(([n, t, d]) => (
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
        </div>)}

        {/* 차별점: 다른 야간 안내와 무엇이 다른지 세 줄로 */}
        <section aria-label="앙코르 골목만 하는 것" className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
          <div className="rounded-3xl border border-line/80 bg-panel p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-[0.14em] text-glow2">앙코르 골목만 하는 것</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">문 연 가게를 알려 주는 게 아니라, 닫으려던 가게를 엽니다</h2>
              </div>
              <Link href="/how" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">어떻게 확정되는지 보기 <Icon name="arrow" /></Link>
            </div>
            <ul className="mt-5 grid gap-3 md:grid-cols-3">
              {[diff[0], diff[1], diff[3]].map((x) => (
                <li key={x.k} className="rounded-2xl bg-panel2 p-4">
                  <span className="text-xs font-bold text-dim">{x.k}</span>
                  <span className="mt-2 block text-sm leading-6 text-dim"><span className="mr-1.5 rounded-full border border-line px-2 py-0.5 text-[0.6875rem] font-bold">보통의 야간 안내</span>{x.a}</span>
                  <b className="mt-2 block text-[0.9375rem] leading-6"><span className="mr-1.5 rounded-full bg-glow px-2 py-0.5 text-[0.6875rem] font-extrabold text-[#1a1200]">앙코르 골목</span>{x.b}</b>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 더 알아보기: 설명은 홈에 잇지 않고 각자의 페이지로 보낸다 */}
        <section aria-label="더 알아보기" className="relative mx-auto w-full max-w-6xl px-4 pb-12 pt-2 sm:px-6">
          <Eyebrow>더 알아보기</Eyebrow>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {TABS.map((x) => (
              <Link key={x.id} href={"/" + x.id} className="group rounded-2xl border border-line/80 bg-panel px-4 py-3.5 transition-colors hover:border-glow/60">
                <span className="flex items-center justify-between gap-2 text-base font-extrabold tracking-tight">{x.t}<Icon name="arrow" className="text-dim group-hover:text-glow2" /></span>
                <span className="mt-0.5 block text-xs leading-5 text-dim">{x.s}</span>
              </Link>
            ))}
          </div>
        </section>
        </>)}

        {/* 안내 페이지 머리: 다른 화면과 같은 밤 띠 + 네 페이지를 오가는 줄 */}
        {cur && (<>
        <div className="night-hero night-vars page-band is-lit">
          <div className="mx-auto w-full max-w-6xl px-4 pb-7 pt-7 sm:px-6 md:pb-9 md:pt-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-bold tracking-wide text-[#ffd58a]">
              <span className="hero-dot h-1.5 w-1.5 rounded-full bg-[#ffb93d]" />
              앙코르 골목 · {cur.s}
            </p>
            <h1 key={cur.id} className="hero-title lamp-on mt-3 font-extrabold tracking-tight">{cur.t}</h1>
            <div aria-hidden="true" className="band-bulbs mt-5 max-w-xs">
              {Array.from({ length: 9 }, (_, i) => <span key={i} />)}
            </div>
          </div>
        </div>
        <nav aria-label="안내 페이지" className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {TABS.map((x) => (
              <Link key={x.id} href={"/" + x.id} aria-current={x.id === view ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors ${x.id === view ? "border-glow bg-glow/15 font-extrabold text-glow2" : "border-line bg-panel font-medium text-dim hover:text-ink"}`}>{x.t}</Link>
            ))}
          </div>
        </nav>
        </>)}

        {view === "about" && (<div>
        {/* 서비스 소개 */}
        <section>
          <div className="mx-auto w-full max-w-6xl px-4 pb-14 pt-8 sm:px-6 md:pb-20 md:pt-10">
            <Eyebrow>서비스 소개</Eyebrow>
            <h2 className="lamp-title text-2xl font-extrabold tracking-tight sm:text-[2rem]">앙코르 골목이 뭔가요?</h2>
            <p className="mt-3 max-w-3xl text-[1.0625rem] leading-8 text-ink/85">
              공연이 끝나고 「뭐 좀 먹고 갈까」 하고 나왔는데 근처 가게가 다 닫혀 있던 적 있으신가요? 사장님도 손님이 올지 몰라서 닫은 것입니다.
              앙코르 골목은 <b>관객의 예약</b>과 <b>사장님의 「이 정도 모이면 열게요」</b>를 미리 맞춰서, 공연 날 밤 그 골목의 가게들이 함께 문을 열게 합니다.
            </p>
            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-line/80 bg-panel2/60 p-6">
                <p className="text-sm font-bold text-dim">지금은</p>
                <ol className="mt-4 flex flex-col gap-4">
                  {about.now.map((t, i) => (
                    <li key={i} className="flex gap-3 text-[0.9375rem] leading-7"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-line text-xs font-bold text-dim">{i + 1}</span><span><b className="mr-1.5">{t[0]}</b>{t[1]}</span></li>
                  ))}
                </ol>
              </div>
              <div className="rounded-2xl border border-glow/50 bg-gradient-to-b from-[#fff3d6] to-[#fffaf0] p-6 shadow-[0_8px_30px_rgba(247,165,28,0.14)]">
                <p className="text-sm font-bold text-glow2">앙코르 골목이 있으면</p>
                <ol className="mt-4 flex flex-col gap-4">
                  {about.then.map((t, i) => (
                    <li key={i} className="flex gap-3 text-[0.9375rem] leading-7"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-glow text-xs font-bold text-[#1a1200]">{i + 1}</span><span><b className="mr-1.5">{t[0]}</b>{t[1]}</span></li>
                  ))}
                </ol>
              </div>
            </div>
            <p className="mt-5 text-sm leading-7 text-dim"><b className="text-ink">이름의 뜻</b> · 앙코르는 공연이 끝난 뒤 한 번 더 이어지는 무대입니다. 공연이 끝난 골목에도 한 시간을 더 잇자는 뜻으로 붙였습니다.</p>
          </div>
        </section>
        <div className="h-12 md:h-16" />

        {/* 골목 소개: 해치가 안내한다 */}
        <section aria-label="골목 소개" className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <div role="group" aria-label="골목 고르기" className="mb-4 flex flex-wrap gap-2 sm:pl-[110px]">
            {Object.entries(ALLEYS).map(([id, a]) => (
              <button key={id} type="button" aria-pressed={alley === id} onClick={() => pick(id)} className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors ${alley === id ? "border-ink bg-ink font-bold text-white" : "border-line bg-panel text-dim hover:border-dim/60 hover:text-ink"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${a.stage === "live" ? "bg-ok" : a.stage === "pilot" ? "bg-glow" : a.stage === "compare" ? "bg-[#3b6fd4]" : "bg-dim/50"}`} />
                {a.district}
              </button>
            ))}
          </div>
          <HaechiGuide
            pose="idea"
            height={150}
            title={
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{info.district} {info.name}</h2>
                <Tag tone={info.stage === "live" ? "ok" : info.stage === "pilot" ? "glow" : "dim"}>{STAGE[info.stage]}</Tag>
              </div>
            }
          >
            <p className="max-w-3xl text-[0.9375rem] leading-7 text-ink/85">{info.why}</p>
            <dl className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-line/80 bg-line/80 sm:grid-cols-3">
              <div className="bg-panel2/70 p-4">
                <dt className="text-xs font-medium text-dim">22시 전에 닫는 가게</dt>
                <dd className="mt-1 text-2xl font-extrabold tracking-tight">{info.close ? `${info.close.rate}%` : "조사 전"}</dd>
                <dd className="mt-0.5 text-xs leading-5 text-dim">{info.close ? `${info.close.roads} 외식업 ${info.close.n}곳, 팀 공개 영업시간 조사(${info.close.at})` : "영업시간 조사를 아직 하지 않은 골목"}</dd>
              </div>
              <div className="bg-panel2/70 p-4">
                <dt className="text-xs font-medium text-dim">오늘 주변에서 열리는 행사</dt>
                <dd className="mt-1 text-2xl font-extrabold tracking-tight">{near === undefined ? "확인 중" : `${near}건`}</dd>
                <dd className="mt-0.5 text-xs leading-5 text-dim">1.5km 안 전체(전시·낮 행사 포함), 서울시 문화행사 정보(실시간)</dd>
              </div>
              <div className="bg-panel2/70 p-4">
                <dt className="text-xs font-medium text-dim">운영 계획</dt>
                <dd className="mt-1.5 text-sm font-bold leading-6">{info.plan}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link href={`/audience?alley=${alley}`} onClick={() => choose("audience")} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-glow px-4 text-sm font-bold text-[#1a1200] shadow-[0_6px_16px_rgba(247,165,28,0.3)] hover:bg-[#ffbd4d]">이 골목 예약 보기 <Icon name="arrow" /></Link>
              <Link href={`/owner?alley=${alley}`} onClick={() => choose("owner")} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-panel px-4 text-sm font-medium hover:border-dim/60">사장님 약정</Link>
              <Link href="/map" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium text-dim hover:text-ink"><Icon name="map" />지도에서 {Object.keys(ALLEYS).length}곳 비교</Link>
            </div>
            <p className="mt-3 text-xs leading-5 text-dim">화면의 공연 일정과 약정 조건은 시연용 가상 자료이고, 가게는 실제 가게(제휴 전)입니다. 닫는 비율과 주변 행사는 실제 자료입니다.</p>
          </HaechiGuide>
        </section>

        {/* 숫자 */}
        <section className="night-hero night-vars">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-5 px-4 sm:px-6 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.k} className="py-6 sm:py-8 lg:px-6 lg:first:pl-0">
                <p className="text-[1.75rem] font-extrabold sm:text-4xl tracking-tight text-[#ffc24d]">{s.v}</p>
                <p className="mt-2 text-sm font-medium leading-6">{s.k}</p>
                <p className="mt-1 text-xs leading-5 text-dim">{s.s}</p>
              </div>
            ))}
          </div>
        </section>

        {nextTab("how", "py-10")}
        </div>)}

        {view === "how" && (<>
        {/* 방식 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-10">
          <Eyebrow>방식</Eyebrow>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-[2rem]">양쪽 조건이 맞을 때만 확정됩니다</h2>
          <p className="mt-3 max-w-2xl leading-7 text-dim">쿠폰과 예약 앱은 이미 문을 연 가게만 돕습니다. 앙코르 골목은 닫힐 가게의 영업을 성사시킵니다.</p>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.t} className="rounded-2xl border border-line/80 bg-panel p-6 shadow-[0_1px_2px_rgba(21,27,48,0.05)]">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-glow/15 text-glow2"><Icon name={s.icon} size={22} /></span>
                  <span className="text-xs font-bold tracking-widest text-dim">{i + 1}단계</span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{s.t}</h3>
                <p className="mt-2 text-sm leading-7 text-dim">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 차별점 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
          <Eyebrow>차별점</Eyebrow>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-[2rem]">열린 가게를 찾아 주는 앱이 아닙니다</h2>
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
          <Eyebrow>사용자</Eyebrow>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-[2rem]">누가 쓰나요</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {roles.map((r) => (
              <Link key={r.href} href={r.href} onClick={() => r.href !== "/gu" && choose(r.href === "/owner" ? "owner" : "audience")} className="group flex flex-col rounded-2xl border border-line/80 bg-panel p-6 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-glow/60 hover:shadow-[0_14px_36px_rgba(21,27,48,0.09)]">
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

        {nextTab("business", "pb-12")}
        </>)}

        {view === "business" && (<>
        {/* 사업화 */}
        <section>
          <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-10">
            <Eyebrow>사업 모델</Eyebrow>
            <h2 className="lamp-title text-2xl font-extrabold tracking-tight sm:text-[2rem]">사장님이 먼저 벌어야 우리도 법니다</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-dim">사장님에게는 손님이 확정된 밤에만, 식대의 최대 5%를 받습니다. 확정되지 않으면 0원입니다. 나머지 운영비는 골목에 손님이 머물러서 이득을 보는 여러 곳이 나눠 냅니다.</p>

            <h3 className="mt-10 text-lg font-extrabold tracking-tight">① 사장님이 얻는 것</h3>
            <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_1.35fr]">
              <div className="rounded-2xl border border-glow/50 bg-gradient-to-b from-[#fff3d6] to-[#fffaf0] p-6">
                <p className="text-base leading-7">예약 <b>2팀</b>이면 밤 2시간에</p>
                <p className="mt-1 text-4xl font-extrabold tracking-tight text-glow2">+5.7만 원</p>
                <p className="mt-3 text-sm leading-6 text-dim">2팀 식대 17.2만 원에서 원가 35%, 수수료 5%, 인건비 3.1만 원, 공과금 1.5만 원을 제외한 금액입니다. 건당 결제액 8.6만 원은 광화문역 상권 21~24시 추정매출을 결제 건수로 나눈 값으로, 추가 주문까지 포함된 상권 평균입니다.</p>
                <p className="mt-3 border-t border-glow/30 pt-3 text-sm leading-6 text-dim">가장 적게 잡으면: 한 팀이 앙코르 메뉴 하나({(FLOOR_TICKET / 10000).toFixed(0)}만 원, 한식 예시·가정)만 주문할 때 2팀 <b className="text-ink">{man(incomeBoth(2).floor)}</b>, 3팀 <b className="text-ink">{man(incomeBoth(3).floor)}</b>입니다. 사장님 화면의 손익 카드는 이 두 기준을 나란히 보여 줍니다.</p>
                <Link href="/owner" onClick={() => choose("owner")} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">내 가게 조건으로 계산해 보기 <Icon name="arrow" /></Link>
              </div>
              <ul className="grid gap-px overflow-hidden rounded-2xl border border-line/80 bg-line/80 sm:grid-cols-3 lg:grid-cols-1">
                {benefits.map((c) => (
                  <li key={c.t} className="flex gap-3 bg-panel p-5">
                    <Icon name="check" className="mt-1 shrink-0 text-ok" />
                    <div><p className="text-base font-extrabold">{c.t}</p><p className="mt-1 text-sm leading-6 text-dim">{c.d}</p></div>
                  </li>
                ))}
              </ul>
            </div>

            <h3 className="mt-10 text-lg font-extrabold tracking-tight">② 누가 얼마를 내나</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-dim">사장님 수수료는 낮게 두고, 다섯 곳이 나눠 냅니다. 사장님 말고는 모두 금액이 가정이고 아직 맺은 계약이 없습니다.</p>
            <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {income.map((c) => (
                <div key={c.who} className="flex flex-col rounded-2xl border border-line/80 bg-panel p-6 shadow-[0_1px_2px_rgba(21,27,48,0.05)]">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-glow/15 text-glow2"><Icon name={c.icon} size={22} /></span>
                    <span className="text-sm font-bold text-dim">{c.who}</span>
                  </div>
                  <p className="mt-5 text-2xl font-extrabold tracking-tight">{c.v}</p>
                  <p className="mt-2 flex-1 text-sm leading-7 text-ink/80">{c.d}</p>
                  <p className="mt-4 border-t border-line/70 pt-3 text-xs leading-5 text-dim">{c.s}</p>
                  {c.who === "티켓 예매사" && <TicketMockButton className="mt-3 justify-center" />}
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-line/80 bg-panel2/70 p-6">
              <h4 className="text-base font-extrabold tracking-tight">수수료는 날짜가 아니라, 골목이 자리 잡았을 때부터 받습니다 <span className="ml-1 text-xs font-medium text-dim">가정 · 팀 제안</span></h4>
              <ol className="mt-4 grid gap-4 md:grid-cols-3">
                {paidWhen.map((c, i) => (
                  <li key={c.t} className="flex gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                    <div><p className="text-sm font-bold">{c.t}</p><p className="mt-1 text-sm leading-6 text-ink/80">{c.d}</p></div>
                  </li>
                ))}
              </ol>
            </div>

            <h3 className="mt-10 text-lg font-extrabold tracking-tight">③ 시장 크기</h3>
            <dl className="mt-3 grid gap-px overflow-hidden rounded-2xl border border-line/80 bg-line/80 sm:grid-cols-3">
              {scale.map((c) => (
                <div key={c.k} className="bg-panel p-5">
                  <dd className="text-[1.75rem] font-extrabold tracking-tight">{c.v}</dd>
                  <dt className="mt-2 text-sm font-medium leading-6">{c.k}</dt>
                  <dd className="mt-2 text-xs leading-5 text-dim">{c.s}</dd>
                </div>
              ))}
            </dl>

            <h3 className="mt-10 text-lg font-extrabold tracking-tight">④ 우리(운영사)가 버는 돈</h3>
            <div className="mt-3"><BizSim /></div>
            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
              <PlatformRevenue />
              <div className="rounded-2xl border border-line/80 bg-panel p-6">
                <h3 className="text-sm font-bold">돈이 실제로 흐르는 것을 보려면</h3>
                <p className="mt-2 text-sm leading-7 text-dim">체험 화면에서 골목을 확정하고, 사장님 화면에서 식대를 청구한 뒤 관객 화면에서 결제해 보세요. 왼쪽 표의 수수료가 그만큼 늘어납니다.</p>
                <Link href="/demo" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">체험 화면 열기 <Icon name="arrow" /></Link>
              </div>
            </div>

            <ol className="mt-4 grid gap-4 md:grid-cols-3">
              {road.map((r, i) => (
                <li key={r.y} className="rounded-2xl border border-line/80 bg-panel p-6">
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${i === 0 ? "bg-ink text-white" : "bg-panel2 text-dim"}`}>{r.y}</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{r.t}</h3>
                  <p className="mt-2 text-sm leading-7 text-dim">{r.d}</p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-glow/50 bg-[#fff6e0] p-6">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold tracking-tight">골목은 한 곳씩이 아니라 통째로 들어옵니다</h3>
                <p className="mt-1 text-sm leading-6 text-dim">상인회나 대표 점주가 골목 단위로 신청하면 영업시간 조사부터 시작합니다. 신청과 시범 운영은 무료입니다.</p>
              </div>
              <Link href="/join" className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-5 text-sm font-bold text-white hover:bg-[#232b4a]">우리 골목도 신청하기 <Icon name="arrow" /></Link>
            </div>
            <p className="mt-4 text-xs leading-5 text-dim">「가정」「가설」「계획가」로 적은 값은 시범 운영 전의 추정이며, 2027년 시범에서 확정률·이행률·매출 변화를 재서 다시 계산합니다.</p>
          </div>
        </section>
        {nextTab("policy", "py-10")}
        </>)}

        {view === "policy" && (<>
        {/* 정책 연계 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 md:pb-24 md:pt-10">
          <Eyebrow>정책 연계</Eyebrow>
          <h2 className="lamp-title text-2xl font-extrabold tracking-tight sm:text-[2rem]">서울시 야간경제 정책의 빈칸을 채웁니다</h2>
          <p className="mt-3 max-w-2xl leading-7 text-dim">행사를 여는 정책은 이미 있습니다. 앙코르 골목은 행사가 끝난 뒤 그 사람들이 근처 골목에 머물도록, 가게가 문을 여는 쪽을 맡습니다.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {policy.map((p) => (
              <div key={p.t} className="rounded-2xl border border-line/80 bg-panel p-6 shadow-[0_1px_2px_rgba(21,27,48,0.05)]">
                <p className="text-xs font-bold text-glow2">{p.k}</p>
                <h3 className="mt-1 text-lg font-extrabold tracking-tight">{p.t}</h3>
                <p className="mt-2 text-sm leading-7 text-ink/80">{p.d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-line/80 bg-panel2/70 p-6">
            <h3 className="text-base font-extrabold tracking-tight">제도 제안 다섯 가지</h3>
            <ol className="mt-4 grid gap-5 md:grid-cols-2">
              {proposals.map((p, i) => (
                <li key={p.t} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                  <div><p className="text-sm font-bold">{p.t}</p><p className="mt-1 text-sm leading-6 text-ink/80">{p.d}</p></div>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-xs leading-5 text-dim">서울시와 협의한 내용이 아니라 팀의 제안입니다. 정책 이름은 서울시 발표와 대회 공고에 나온 것을 따랐고, 「골목별 야간 영업률」은 자치구 화면에서 이미 계산해 보여 줍니다.</p>
          </div>
        </section>

        </>)}

        {/* 마무리 안내 */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
          <div className="night-band flex flex-col items-start justify-between gap-6 rounded-3xl p-8 md:flex-row md:items-center md:p-10">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">예약 한 건이 가게 세 곳을 켭니다</h2>
              <p className="mt-2 max-w-xl leading-7 text-white/70">관객 화면과 사장님 화면을 나란히 놓고, 예약이 들어오는 순간 골목이 확정되는 과정을 직접 눌러 보세요.</p>
            </div>
            {origin && (
              <div className="hidden shrink-0 items-center gap-3 lg:flex">
                <Qr text={origin} size={84} />
                <p className="text-xs leading-5 text-white/70"><span className="block text-sm font-bold text-white">휴대폰으로 열기</span>카메라로 찍으면<br />같은 화면이 열립니다</p>
              </div>
            )}
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/demo" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-glow px-5 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]"><Icon name="play" />체험하기</Link>
              <Link href="/gu" className="inline-flex min-h-12 items-center rounded-xl border border-white/25 px-5 text-sm font-medium text-white hover:border-white/50">자치구 대시보드</Link>
            </div>
          </div>
        </section>

        {/* 팀 */}
        {home && (
        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid items-center gap-8 rounded-3xl border border-line/80 bg-panel p-8 md:grid-cols-[auto_1fr_auto] md:p-10">
            <div className="haechi-stage inline-flex justify-self-center"><Haechi pose="basic" height={150} /></div>
            <div className="min-w-0 text-center md:text-left">
              <p className="text-xs font-bold tracking-[0.14em] text-glow2">만든 팀</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight">해치 24시</h2>
              <p className="mt-2 leading-7 text-dim">2026 서울 야간경제 활성화 해커톤 · 01 골목 연결<br />서울 열린데이터광장의 상권·문화행사·실시간 인구 데이터로 만들었습니다.</p>
              <HaechiCredit className="mt-3" />
            </div>
            <div className="flex flex-col gap-2 justify-self-center md:justify-self-end">
              <Link href="/sources" className="inline-flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-panel2/60 px-4 text-sm font-medium hover:border-dim/60">데이터 출처 <Icon name="arrow" /></Link>
              <Link href="/inquiry" className="inline-flex min-h-11 items-center justify-between gap-3 rounded-xl border border-line bg-panel2/60 px-4 text-sm font-medium hover:border-dim/60">문의 <Icon name="arrow" /></Link>
            </div>
          </div>
        </section>
        )}
      </main>
      <SiteFooter />
      <TabBar />
      <ChatHelper />
    </>
  );
}
