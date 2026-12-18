"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme";
import { TicketMockButton } from "@/components/ticket";
import { PlatformRevenue } from "@/components/platform";
import { Alley, Btn, Card, Gauge, Loading, Notice, Qr, Tag } from "@/components/ui";
import { act, currentAlley, currentRoom, newRoom, useLive, withAlley, won } from "@/lib/client";
import type { AdminView } from "@/lib/views";
import { josa } from "@/lib/josa";

const pct = (v: number) => `${Math.round(v * 100)}%`;
type Tab = "audience" | "ops" | "owner";

export default function DemoPage() {
  const [room, setRoom] = useState<string | null>(null);
  const { data, error, reload } = useLive<AdminView>(room ? "role=admin" : null);
  const [origin, setOrigin] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [frames, setFrames] = useState(0); // 초기화할 때 양쪽 화면을 새로 띄운다
  const [reveal, setReveal] = useState(false);
  const [tab, setTab] = useState<Tab>("ops");
  const [now, setNow] = useState(0);
  const [copied, setCopied] = useState(false);
  const [auto, setAuto] = useState<string | null>(null); // 자동 시연이 지금 하는 일
  const [focus, setFocus] = useState<Tab | null>(null); // 자동 시연 중 지금 봐야 할 화면
  const [autoShop, setAutoShop] = useState<string | null>(null);
  const [easy, setEasy] = useState(true); // 쉬운 보기: 설명 한 칸과 화면 하나만
  const [who, setWho] = useState<"audience" | "owner">("audience"); // 쉬운 보기에서 보이는 화면
  const [scene, setScene] = useState(0); // 쉬운 보기 다섯 장면 가운데 지금
  const [watched, setWatched] = useState(false);
  const [nextRoom] = useState(newRoom); // 「새 방으로 다시 시작」이 갈 방

  // 들어올 때마다 나만 쓰는 시연 방을 만든다. 주소에 방 번호가 있으면 그 방에 함께 들어간다
  useEffect(() => {
    setOrigin(window.location.origin);
    setEasy(window.localStorage.getItem("encore.demoView") !== "full");
    let r = currentRoom();
    if (!r) {
      r = newRoom();
      const a = currentAlley();
      window.history.replaceState(null, "", `/demo?room=${r}${a ? `&alley=${encodeURIComponent(a)}` : ""}`);
      currentRoom(); // 이 탭에 방 번호를 기억시킨다
    }
    setRoom(r);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!data || !room) return <main className="p-6"><Loading error={error} /></main>;
  const run = async (a: Parameters<typeof act>[0], done?: string, refresh = false) => {
    setBusy(true);
    const e = await act(a);
    setMsg(e);
    setOk(e ? null : (done ?? null));
    await reload();
    if (refresh && !e) {
      setAutoShop(null);
      setFrames((f) => f + 1);
    }
    setBusy(false);
  };
  // 30초 자동 시연: 한 번에 한 화면만 밝혀서 관객 → 사장님 → 관객 → 가운데 순서로 보여 준다
  const runAuto = async () => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const get = (q: string) => fetch(withAlley(`/api/state?${q}`), { cache: "no-store" }).then((r) => r.json());
    // 관객 화면(같은 브라우저)의 손님 번호를 쓰면 그 화면에 「내 예약」으로 나온다
    const cid = window.localStorage.getItem("encore.cid") || `auto-${room}`;
    const show = (to: Tab, label: string, n: number) => {
      setFocus(to);
      setTab(to);
      if (to !== "ops") setWho(to);
      setScene(n);
      setAuto(label);
    };
    const doAct = async (a: Parameters<typeof act>[0]) => {
      const e = await act(a);
      await reload();
      if (e) throw new Error(e);
    };
    setBusy(true);
    // 좁은 화면의 쉬운 보기에서는 폰 화면이 설명 아래에 있으므로 그쪽으로 내려 준다
    if (easy && window.innerWidth < 1024) document.getElementById("demo-phones")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setMsg(null);
    setOk(null);
    try {
      show("ops", "준비 · 한 팀만 더 오면 켜지는 상태로 맞추는 중", 0);
      const e0 = await act({ type: "reset", preset: "almost", instant: true });
      if (e0) throw new Error(e0);
      await reload();
      const a = (await get("role=admin")) as AdminView;
      const shop = a.shops.find((v) => v.grows > 0) ?? a.shops.find((v) => v.canAdd);
      if (!shop) throw new Error("예약할 가게를 찾지 못했어요.");
      setAutoShop(shop.id); // 점주 화면을 예약이 들어갈 가게로 맞춘다
      setFrames((f) => f + 1);
      await wait(1500);

      show("audience", `1/5 · 손님 화면 — 지금은 불이 꺼져 있습니다. 곧 ${shop.name}에 2명을 예약합니다`, 1);
      await wait(3000);
      await doAct({ type: "reserve", cid, nick: "자동 시연", shopId: shop.id, party: 2 });
      show("audience", "1/5 · 손님 화면 — 예약 한 건으로 골목이 확정되어 불이 켜졌습니다", 2);
      await wait(4000);

      const mine = ((await get(`cid=${cid}`)) as { mine: { id: string; shopId?: string }[] }).mine.find((m) => !m.shopId || m.shopId === shop.id);
      if (!mine) throw new Error("예약을 찾지 못했어요.");
      show("owner", `2/5 · 사장님 화면 — ${shop.name}에 예약이 들어왔고 영업이 확정됐습니다`, 2);
      await wait(4000);
      await doAct({ type: "checkin", shopId: shop.id, resId: mine.id });
      show("owner", "3/5 · 사장님 화면 — 손님이 도착해 입장을 확인했습니다", 3);
      await wait(2500);
      await doAct({ type: "bill", shopId: shop.id, resId: mine.id, amount: shop.menuPrice });
      show("owner", `3/5 · 사장님 화면 — 식대 ${won(shop.menuPrice)}을 청구했습니다`, 3);
      await wait(2500);

      show("audience", "4/5 · 손님 화면 — 식대 청구가 도착했습니다. 식사한 만큼만 결제합니다", 4);
      await wait(2000);
      await doAct({ type: "pay", cid, resId: mine.id });
      await wait(2000);

      show("ops", "5/5 · 구청에 남는 기록과 운영사 수입이 늘었습니다", 5);
      await wait(3000);
      setWatched(true);
      setOk("자동 시연이 끝났어요. 아래 「자치구에 남는 숫자」와 「운영사 수입」을 확인해 보세요.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "자동 시연을 끝내지 못했어요.");
    }
    setFocus(null);
    setAuto(null);
    setBusy(false);
  };
  const local = /localhost|127\.0\.0\.1/.test(origin);
  const s = data.stats;
  const open = data.phase === "open";
  const waiting = open && data.gauge.need === 0; // 조건은 맞았지만 마감 전
  const ago = now && data.updatedAt ? Math.max(0, Math.round((now - data.updatedAt) / 1000)) : null;
  const igniter = data.shops.find((v) => v.grows > 0) ?? data.shops[1];
  const audienceSrc = withAlley("/audience?embed=1");
  const ownerSrc = withAlley(`/owner?embed=1&shop=${autoShop ?? igniter?.id ?? ""}`);
  const share = `${origin}${withAlley("/demo")}`;

  const pickView = (v: boolean) => {
    setEasy(v);
    window.localStorage.setItem("encore.demoView", v ? "easy" : "full");
  };
  const scenes = [
    "손님이 공연 뒤에 갈 가게를 미리 예약해요",
    "예약이 모이면 가게들이 오늘 밤 문을 열기로 확정해요",
    "사장님이 손님 도착을 확인하고 음식값을 청구해요",
    "손님은 미리 낸 돈 없이, 식사한 뒤에 음식값을 결제해요",
    "구청에는 「밤에 몇 곳이 열었는지」 기록이 남아요",
  ];

  const steps = [
    { t: "예약해서 골목 켜기", d: `왼쪽 관객 화면에서 「점화 추천」이 붙은 ${josa(igniter?.name ?? "가게", "을/를")} 예약`, done: data.phase === "confirmed", tab: "audience" as Tab },
    { t: "입장 확인 · 식대 청구", d: "오른쪽 사장님 화면의 예약 목록에서 입장 확인 → 식대 청구", done: s.billed > 0, tab: "owner" as Tab },
    { t: "식대 결제", d: "왼쪽 관객 화면에서 결제하기 (미리 낸 돈은 없습니다)", done: s.paidCount > 0, tab: "audience" as Tab },
    { t: "남는 숫자 확인", d: "아래 자치구 지표와 운영사 수입이 바뀐 것을 확인", done: s.paidCount > 0, tab: "ops" as Tab },
  ];
  const cur = steps.findIndex((x) => !x.done);

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-4">
      <header className="night-hero night-vars page-band is-lit -mx-4 -mt-4 mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:py-5">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="처음으로" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-panel text-dim"><Icon name="back" /></Link>
          <div>
            <h1 className="hero-title !text-xl font-extrabold tracking-tight">심사위원 체험</h1>
            <p className="text-xs text-white/65">{data.event.venue} · {data.event.title} {data.event.endsAt} 종료 · {data.event.note}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={s.closed ? "dim" : data.phase === "confirmed" ? "glow" : data.phase === "failed" ? "bad" : "dim"}>
            {open ? (waiting ? "조건 충족 · 확정 대기" : "예약·약정 받는 중") : s.closed ? "영업 종료" : data.phase === "confirmed" ? "확정됨" : "무산됨"}
          </Tag>
          <Tag tone="ok">시연 방 {room}</Tag>
          <Tag>저장소: {data.store === "supabase" ? "Supabase" : "서버 메모리"}</Tag>
          <div role="group" aria-label="보기 방식" className="flex rounded-full border border-line bg-panel p-0.5 text-xs font-bold">
            {([[true, "쉬운 보기"], [false, "자세히 보기"]] as [boolean, string][]).map(([v, t]) => (
              <button key={t} type="button" aria-pressed={easy === v} disabled={!!auto} onClick={() => pickView(v)} className={`min-h-8 rounded-full px-3 ${easy === v ? "bg-ink text-panel" : "text-dim"}`}>{t}</button>
            ))}
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className={`mb-4 flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-panel px-4 py-3 text-xs leading-5 text-dim ${easy ? "hidden" : "flex"}`}>
        <p>
          <b className="text-ink">이 방은 지금 여신 분만 씁니다.</b> 다른 심사위원이 눌러도 이 화면은 바뀌지 않습니다. 방은 마지막 조작 2시간 뒤 지워집니다.
          {ago !== null && <span className="ml-1 tabular-nums">· 마지막 조작 {ago < 60 ? `${ago}초` : `${Math.floor(ago / 60)}분`} 전</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { navigator.clipboard?.writeText(share).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); }} className="min-h-9 rounded-lg border border-line bg-panel px-3 font-medium text-ink hover:border-dim/60">
            {copied ? "복사했어요" : "이 방 함께 보기 링크 복사"}
          </button>
          <a href={`/demo?room=${nextRoom}${currentAlley() ? `&alley=${encodeURIComponent(currentAlley()!)}` : ""}`} className="inline-flex min-h-9 items-center rounded-lg border border-line bg-panel px-3 font-medium text-ink hover:border-dim/60">새 방으로 다시 시작</a>
        </div>
      </div>

      <div role="tablist" aria-label="보는 화면" className={`mb-4 grid-cols-3 gap-1 rounded-xl bg-panel2 p-1 xl:hidden ${easy ? "hidden" : "grid"}`}>
        {([["audience", "관객"], ["ops", "운영"], ["owner", "사장님"]] as [Tab, string][]).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 rounded-lg text-sm font-bold ${tab === k ? "bg-panel text-ink shadow-sm" : "text-dim"}`}>{t}</button>
        ))}
      </div>

      <div className={easy ? "mx-auto grid max-w-5xl items-start gap-4 lg:grid-cols-2" : "grid gap-4 xl:grid-cols-[400px_1fr_400px]"}>
        {easy && (
          <Card className="lg:col-span-2">
            <p className="text-xs font-bold text-glow2">처음 보시는 분께</p>
            <h2 className="mt-1 text-2xl font-extrabold leading-9">공연 뒤에 갈 가게를 미리 예약하면,<br />일찍 닫던 골목 가게가 그날 밤 문을 엽니다.</h2>
            <p className="mt-2 text-sm leading-6 text-dim">아래 버튼을 한 번만 누르세요. 30초 동안 손님 화면과 사장님 화면을 차례로 밝혀 보여 드립니다. 두 화면은 나란히 있고, 끝난 뒤에는 직접 눌러 봐도 됩니다.</p>
            <div className="mt-4">
              <Btn disabled={busy} onClick={runAuto} className="w-full text-base"><Icon name="play" />{auto ? "보여 드리는 중…" : watched ? "다시 보기 (30초)" : "30초 시연 보기"}</Btn>
            </div>
            <p aria-live="polite" className={`mt-3 rounded-xl p-3 text-sm font-bold leading-6 ${auto ? "bg-[#fff6e0] text-glow2" : "hidden"}`}>{auto}</p>
            <ol className="mt-4 flex flex-col gap-2 lg:grid lg:grid-cols-5">
              {scenes.map((t, i) => {
                const on = !!auto && scene === i + 1;
                const done = (!!auto && scene > i + 1) || (!auto && watched);
                return (
                  <li key={t} aria-current={on ? "step" : undefined} className={`flex items-center gap-3 rounded-xl border p-3 text-sm leading-6 lg:flex-col lg:items-start lg:gap-2 lg:text-[0.8125rem] lg:leading-5 ${on ? "border-glow bg-[#fff6e0] font-bold" : "border-line/80"}`}>
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${done ? "bg-ok text-white" : on ? "bg-glow text-[#1a1200]" : "bg-line text-dim"}`}>{done ? "✓" : i + 1}</span>
                    <span className={done ? "text-dim" : ""}>{t}</span>
                  </li>
                );
              })}
            </ol>
            <Notice text={msg} />
            {watched && !auto && (
              <div className="mt-4 rounded-xl bg-panel2/60 p-4 text-sm leading-6">
                <b>방금 본 것:</b> 예약 한 건이 더해지자 가게 {data.gauge.litCount}곳이 오늘 밤 22시부터 24시까지 문을 열기로 확정됐습니다. 예약이 모자라면 아무도 열지 않고, 손님이 낸 돈도 없습니다.
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-dim lg:hidden">화면 바꿔 보기</span>
              {([["audience", "손님 화면"], ["owner", "사장님 화면"]] as ["audience" | "owner", string][]).map(([k, t]) => (
                <button key={k} type="button" aria-pressed={who === k} disabled={!!auto} onClick={() => setWho(k)} className={`min-h-9 rounded-lg border px-3 font-bold lg:hidden ${who === k ? "border-glow bg-[#fff6e0] text-ink" : "border-line bg-panel text-dim"}`}>{t}</button>
              ))}
              <button type="button" disabled={!!auto} onClick={() => pickView(false)} className="ml-auto min-h-9 font-bold text-glow2 underline">직접 눌러 보려면 · 자세히 보기</button>
            </div>
            <p className="mt-3 text-xs leading-5 text-dim">공연 일정과 약정 조건은 시연용 가상 자료이고 가게는 실제 가게(제휴 전)입니다. 예약과 결제는 실제 돈이 오가지 않는 모의입니다.</p>
          </Card>
        )}
        {easy && auto && <p className="fixed inset-x-3 top-3 z-40 rounded-xl border border-glow bg-[#fff6e0] p-3 text-sm font-bold leading-6 text-glow2 shadow-lg lg:hidden">{auto}</p>}
        <span id="demo-phones" className={easy ? "block scroll-mt-20 lg:hidden" : "hidden"} />
        <Phone title={easy ? "손님 화면" : "관객 화면"} src={audienceSrc} k={frames} show={easy ? who === "audience" : tab === "audience"} solo={easy} focus={easy ? (focus === "audience" ? true : focus === "owner" ? false : null) : focus ? focus === "audience" : null} />

        <div className={easy ? "hidden" : `min-w-0 flex-col gap-4 xl:flex ${tab === "ops" ? "flex" : "hidden"}`}>
          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold">1분 따라 하기</h2>
              <span className="text-xs text-dim">{cur < 0 ? "끝까지 보셨습니다" : `${cur + 1} / ${steps.length} 단계`}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-glow/60 bg-[#fff6e0] p-3">
              <Btn disabled={busy} onClick={runAuto}><Icon name="play" />{auto ? "자동 시연 중…" : "30초 자동 시연"}</Btn>
              <p aria-live="polite" className="min-w-0 flex-1 text-sm leading-6">{auto ? <b className="text-glow2">{auto}</b> : <span className="text-dim">한 번만 누르세요. 손님 화면 → 사장님 화면 → 손님 화면 순서로, 봐야 할 화면만 밝혀서 차례로 보여 줍니다.</span>}</p>
            </div>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 2xl:grid-cols-4">
              {steps.map((x, i) => (
                <li key={x.t} aria-current={i === cur ? "step" : undefined} className={`rounded-xl border p-3 ${i === cur ? "border-glow bg-[#fff6e0]" : "border-line/80 bg-panel2/50"}`}>
                  <div className="flex items-center gap-2">
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${x.done ? "bg-ok text-white" : i === cur ? "bg-glow text-[#1a1200]" : "bg-line text-dim"}`}>{x.done ? "✓" : i + 1}</span>
                    <span className={`text-sm font-bold ${x.done ? "text-dim" : ""}`}>{x.t}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-dim">{x.d}</p>
                  {i === cur && x.tab !== "ops" && <button type="button" onClick={() => setTab(x.tab)} className="mt-1 text-xs font-bold text-glow2 underline xl:hidden">{x.tab === "audience" ? "관객" : "점주"} 화면 열기</button>}
                </li>
              ))}
            </ol>
            {data.phase === "failed" && <p className="mt-3 text-xs text-bad">이번 공연은 무산된 상태입니다. 아래 「확정 직전」을 누르면 다시 시작합니다.</p>}
          </Card>

          <Card glow={data.phase === "confirmed"}>
            <Gauge need={data.gauge.need} have={data.gauge.have} total={data.gauge.total} phase={data.phase} litCount={data.gauge.litCount} />
            <div className="mt-6"><Alley shops={data.shops} big pending={waiting} /></div>
            {data.lighters.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {data.lighters.map((l, i) => <Tag key={i} tone="glow"><Icon name="bulb" /> 점등자 {l.nick} · 가게 {l.lit}곳</Tag>)}
              </div>
            )}
          </Card>

          <div className="flex flex-col gap-2 empty:hidden">
            <Notice text={msg} />
            <Notice text={ok} tone="ok" />
          </div>

          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold">자치구에 남는 숫자 <span className="font-normal text-dim">· 이 골목 · 실시간</span></h2>
              <Link href={withAlley("/gu")} className="text-xs text-dim underline">자치구 대시보드</Link>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line/80 bg-line/80 text-center">
              <div className="bg-panel2/70 p-3">
                <dt className="text-xs text-dim">골목 야간 영업률</dt>
                <dd className={`mt-1 text-lg font-extrabold tabular-nums ${data.phase === "confirmed" ? "text-glow2" : ""}`}>{data.phase === "confirmed" ? pct(s.nightOpenRate) : "0%"}</dd>
                <dd className="text-xs text-dim">{data.phase === "confirmed" ? `확정 ${s.lit}곳 ÷ ${s.shopCount}곳` : waiting ? `마감 때 ${pct(s.nightOpenRate)} 예정` : "확정 전"}</dd>
              </div>
              <div className="bg-panel2/70 p-3">
                <dt className="text-xs text-dim">점포 확정률</dt>
                <dd className={`mt-1 text-lg font-extrabold tabular-nums ${data.phase === "confirmed" ? "text-glow2" : ""}`}>{data.phase === "confirmed" ? pct(s.confirmRate) : "0%"}</dd>
                <dd className="text-xs text-dim">약정 {s.pledged}곳 가운데</dd>
              </div>
              <div className="bg-panel2/70 p-3">
                <dt className="text-xs text-dim">예상 추가 매출</dt>
                <dd className={`mt-1 text-lg font-extrabold tabular-nums ${s.expected > 0 ? "text-glow2" : ""}`}>{won(s.expected)}</dd>
                <dd className="text-xs text-dim">확정 예약 {s.confirmedCount - s.noShow}팀 × 앙코르 메뉴 · 자치구 화면과 같은 값</dd>
              </div>
            </dl>
          </Card>

          <PlatformRevenue live />

          <Card>
            <h2 className="text-sm font-bold">시연 조작</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn kind="ghost" disabled={busy} onClick={() => run({ type: "reset", preset: "almost", instant: true }, "확정 직전 상태로 바꿨어요. 즉시 확정이 켜졌습니다.", true)}>확정 직전 (1팀 남음)</Btn>
              <Btn kind="ghost" disabled={busy} onClick={() => run({ type: "reset", preset: "start", instant: true }, "처음 상태로 바꿨어요. 확정까지 3팀이 필요합니다.", true)}>처음부터 (확정까지 3팀)</Btn>
              <Btn kind="ghost" disabled={busy} onClick={() => run({ type: "reset", preset: "empty" }, "예약 열림 직후 상태로 바꿨어요. 두 곳만 약정했습니다.", true)}>예약 열림 직후</Btn>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Btn disabled={busy || data.phase === "failed" || s.closed} onClick={() => run({ type: "ghost" }, "가상 관객 1팀이 예약했어요.")}><Icon name="users" />가상 관객 1팀 추가</Btn>
              <span className="text-xs leading-5 text-dim">혼자라면 이 버튼으로 나머지 팀을 채우세요. 점화 추천 가게에 2명 예약이 들어갑니다. 가게를 고르려면 아래 표의 「+1팀」.</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
              <Btn kind={data.instant ? "main" : "ghost"} disabled={busy} onClick={() => run({ type: "instant", on: !data.instant }, data.instant ? "즉시 확정을 껐어요. 마감 시각에 한 번에 확정합니다." : "즉시 확정을 켰어요.")}>
                시연용 즉시 확정: {data.instant ? "켜짐" : "꺼짐"}
              </Btn>
              <Btn kind="ghost" disabled={busy || !open} onClick={() => run({ type: "confirmNow" }, "마감 시각으로 넘겼어요.")}>마감 시각으로 넘기기 (전날 18시)</Btn>
              <Tag tone={data.instant ? "glow" : "dim"}>{data.instant ? "지금: 조건이 맞는 순간 확정" : "지금: 마감 때 한 번에 확정"}</Tag>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Btn kind="ghost" disabled={busy || data.phase !== "confirmed" || s.closed} onClick={() => run({ type: "endNight", one: true }, "노쇼 1건이 기록됐어요. 2번째는 경고, 3번째부터는 보증금을 겁니다.")}>노쇼 1건 발생</Btn>
              <Btn kind="ghost" disabled={busy || data.phase !== "confirmed" || s.started} onClick={() => run({ type: "startShow" }, "공연 시작으로 넘겼어요. 이제 확정 예약은 취소할 수 없습니다.")}>공연 시작으로 넘기기</Btn>
              <Btn kind="ghost" disabled={busy || data.phase !== "confirmed" || s.closed} onClick={() => run({ type: "endNight" }, "영업 종료(24시)로 넘겼어요. 가상 관객은 다녀간 것으로 정산하고, 직접 한 예약 가운데 오지 않은 건만 미방문으로 남깁니다.")}>영업 종료로 넘기기 (24시)</Btn>
              {s.closed && <Tag>영업 종료 · 미방문 {s.noShow}건 · 다시 하려면 위의 「확정 직전」</Tag>}
            </div>
            <p className="mt-3 text-xs leading-5 text-dim">
              즉시 확정이 켜져 있으면 조건이 맞는 순간 바로 확정됩니다. 끄면 실제처럼 마감 시각에 한 번에 확정합니다.
              「확정 직전」과 「처음부터」는 즉시 확정을 함께 켭니다. 초기화하면 양쪽 화면도 새로 시작합니다.
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">가게별 현황</h2>
              <button type="button" onClick={() => setReveal(!reveal)} className="text-xs text-dim underline">{reveal ? "비공개 조건 가리기" : "비공개 조건 보기 (운영자)"}</button>
            </div>
            <div className="mt-2 max-h-[26rem] overflow-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-dim">
                    <th className="py-1 font-normal">가게</th><th className="py-1 font-normal">조건 (N곳 / X팀)</th><th className="py-1 text-right font-normal">예약</th><th className="py-1 text-right font-normal">상태</th><th className="py-1 text-right font-normal">가상 관객</th>
                  </tr>
                </thead>
                <tbody>
                  {data.shops.map((v) => (
                    <tr key={v.id} className="border-t border-line">
                      <td className="py-2 font-medium">{v.name} <span className="text-xs text-dim">{v.cat}{v.closes && ` · 평소 ${v.closes}까지`}</span></td>
                      <td className="py-2 tabular-nums text-dim">{!v.pledged ? "약정 전" : reveal && v.pledge ? `${v.pledge.n}곳 / ${v.pledge.x}팀` : "비공개"}</td>
                      <td className="py-2 text-right tabular-nums">{v.count}/{v.seats}팀{data.phase === "failed" && v.cancelled > 0 && <span className="ml-1 text-xs text-bad">취소 {v.cancelled}팀</span>}</td>
                      <td className="py-2 text-right">
                        {v.lit ? (open ? <span className="inline-flex rounded-full border border-glow px-2 py-0.5 text-xs font-medium text-glow2">확정 대기</span> : <Tag tone="glow">영업 확정</Tag>) : v.pickup ? <Tag tone="ok">포장 픽업</Tag> : <Tag>{!v.pledged ? "약정 전" : open ? "조건 대기" : "안 열어요"}</Tag>}
                      </td>
                      <td className="py-1 text-right">
                        <button type="button" disabled={busy || !v.canAdd} onClick={() => run({ type: "ghost", shopId: v.id }, `${v.name}에 가상 관객 1팀이 예약했어요.`)} className="min-h-9 rounded-lg border border-line bg-panel px-2.5 text-xs font-bold text-ink hover:border-glow disabled:opacity-35">+1팀</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reveal && <p className="mt-2 text-xs leading-5 text-dim">시연이라 조건을 보여 줍니다. 실제 서비스에서는 점주 인증을 거친 본인 조건만 보이고, 묶음 계산은 서버에서만 합니다.</p>}
          </Card>

          <Card>
            <h2 className="text-sm font-bold">{data.phase === "confirmed" ? "왜 이 가게들이 확정됐나" : waiting ? "왜 이 가게들이 확정 예정인가" : "확정 근거"} <span className="font-normal text-dim">· 서버가 계산한 묶음</span></h2>
            {data.gauge.litCount > 0 ? (
              <ul className="mt-3 flex flex-col gap-1.5 text-sm">
                {data.shops.filter((v) => v.lit).map((v) => (
                  <li key={v.id} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg bg-panel2/70 px-3 py-2">
                    <b>{v.name}</b>
                    <span className="text-xs tabular-nums text-dim">
                      {!v.pledge ? <>예약 {v.count}팀 · 조건 충족</> : data.phase !== "confirmed" ? (
                        <>함께 여는 가게 <b className="text-ink">{data.gauge.litCount}곳</b> ≥ 조건 {v.pledge.n}곳 · 예약 <b className="text-ink">{v.count}팀</b> ≥ 조건 {v.pledge.x}팀</>
                      ) : (
                        <>
                          함께 여는 가게 <b className="text-ink">{data.gauge.litCount}곳</b> ≥ 조건 {v.pledge.n}곳 ·{" "}
                          {v.countAt != null ? <>확정 때 예약 <b className="text-ink">{v.countAt}팀</b> ≥ 조건 {v.pledge.x}팀</> : <>확정 때 조건 {v.pledge.x}팀 충족</>}
                          {v.late > 0 && <> · 이후 취소 <b className="text-bad">{v.late}팀</b></>}
                          {(v.late > 0 || (v.countAt != null && v.count !== v.countAt)) && <> · 지금 {v.count}팀</>}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs leading-5 text-dim">아직 조건이 맞는 가게 묶음이 없습니다. 가게마다 「함께 여는 가게 수」와 「내 가게 예약 팀 수」 두 조건이 동시에 맞는 가장 큰 묶음을 서버가 찾습니다.</p>
            )}
            <h3 className="mt-4 text-xs font-bold text-dim">최근 기록</h3>
            {data.log.length === 0 ? <p className="mt-1 text-xs text-dim">아직 조작한 기록이 없습니다.</p> : (
              <ol className="mt-1.5 flex max-h-56 flex-col gap-1 overflow-y-auto text-xs leading-5">
                {data.log.map((l, i) => (
                  <li key={i} className="flex gap-2"><time className="shrink-0 tabular-nums text-dim">{new Date(l.t).toLocaleTimeString("ko-KR", { hour12: false })}</time><span className={/^(확정|무산)/.test(l.text) ? "font-bold text-glow2" : ""}>{l.text}</span></li>
                ))}
              </ol>
            )}
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">티켓 예매사 연동 (계획)</h2>
              <TicketMockButton />
            </div>
            <p className="mt-1 text-xs leading-5 text-dim">예매 완료 화면에 골목 게이지 위젯을 붙이고, 예약한 관객은 가게에서 입장 QR을 보여 줍니다.</p>
            <h2 className="mt-5 border-t border-line pt-4 text-sm font-bold">휴대폰으로 직접 해 보기</h2>
            <p className="mt-1 text-xs text-dim">QR로 열면 이 방({room})에 함께 들어옵니다.</p>
            <div className="mt-3 flex flex-wrap items-start gap-6">
              {origin && (
                <>
                  <figure className="flex flex-col items-center gap-1"><Qr text={origin + withAlley("/audience")} size={130} /><figcaption className="text-xs text-dim">관객 · <a href={withAlley("/audience")} target="_blank" rel="noreferrer" className="font-bold text-glow2 underline">이 기기에서 열기</a></figcaption></figure>
                  <figure className="flex flex-col items-center gap-1"><Qr text={origin + withAlley("/owner")} size={130} /><figcaption className="text-xs text-dim">점주 · <a href={withAlley("/owner")} target="_blank" rel="noreferrer" className="font-bold text-glow2 underline">이 기기에서 열기</a></figcaption></figure>
                </>
              )}
              {local && (
                <p className="max-w-xs text-xs leading-5 text-bad">
                  지금 주소가 localhost라서 이 QR은 이 컴퓨터에서만 열립니다. 휴대폰으로 열려면 배포 주소나 같은 와이파이의 IP 주소로 이 화면을 여세요.
                </p>
              )}
            </div>
          </Card>
        </div>

        <Phone title={"사장님 화면"} src={ownerSrc} k={frames} show={easy ? who === "owner" : tab === "owner"} solo={easy} focus={easy ? (focus === "owner" ? true : focus === "audience" ? false : null) : focus ? focus === "owner" : null} />
      </div>
    </main>
  );
}

function Phone({ title, src, k, show, focus, solo }: { title: string; src: string; k: number; show: boolean; focus: boolean | null; solo?: boolean }) {
  // 주소가 바뀌어도(점화 추천 가게가 바뀌어도) 틀을 다시 띄우지 않도록 처음 주소를 붙잡아 둔다
  const [fixed, setFixed] = useState({ k, src });
  if (fixed.k !== k) setFixed({ k, src });
  return (
    <div className={`transition-opacity duration-500 ${solo ? "lg:block" : "xl:block"} ${show ? "block" : "hidden"} ${focus === false ? "pointer-events-none opacity-25" : ""}`}>
      <p className={`mb-2 text-center text-sm font-bold ${solo ? "block" : "hidden xl:block"} ${focus ? "text-glow2" : "text-dim"}`}>{title}{focus && " · 지금 여기를 보세요"}</p>
      <div className={`mx-auto max-w-md overflow-hidden rounded-[2rem] border-4 bg-night transition-shadow duration-500 xl:max-w-none ${focus ? "border-glow shadow-[0_0_0_6px_rgba(255,184,77,0.35)]" : "border-[#151b30]"}`}>
        <iframe key={k} src={fixed.src} title={title} className="h-[780px] w-full" />
      </div>
    </div>
  );
}
