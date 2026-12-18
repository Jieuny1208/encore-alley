"use client";
import { REAL_SHOPS_AT } from "@/lib/realShops";
import { HaechiGuide } from "@/components/haechi";
import { ShareSheet } from "@/components/share";
import Link from "next/link";
import { Help } from "@/components/term";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Alley, Btn, Card, Gauge, Loading, Notice, Qr, Sheet, Shell, Stepper, Tag } from "@/components/ui";
import { act, currentAlley, isEmbed, meters, newId, useLive, useRole, useStored, withAlley, won } from "@/lib/client";
import { Nearby, useEvents } from "@/components/nearby";
import type { AudienceView } from "@/lib/views";
import { josa } from "@/lib/josa";

type ShopV = AudienceView["shops"][number];
type MineV = AudienceView["mine"][number];

export default function AudiencePage() {
  useRole("audience");
  const [cid, , ready] = useStored("encore.cid", newId);
  const [nick] = useStored("encore.nick");
  const [tk, setTk] = useStored("encore.ticket");
  const ticket = tk === "1";
  const { data, error, reload } = useLive<AudienceView>(ready && cid ? `role=audience&cid=${cid}` : null);
  const [pick, setPick] = useState<ShopV | null>(null);
  const [party, setParty] = useState(2);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(false);
  const [origin, setOrigin] = useState("");
  const events = useEvents();
  const [alley, setAlley] = useState("gwanghwamun");
  const [sharing, setSharing] = useState(false);
  const [kind, setKind] = useState("전체"); // 음식 종류로 가게 고르기
  const [near, setNear] = useState(false); // 공연장에서 걸어서 10분 안쪽인 가게만, 가까운 순으로
  const [embed, setEmbed] = useState(false);
  const prevPhase = useRef<string | null>(null);
  const wanted = useRef<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setEmbed(isEmbed());
    setAlley(currentAlley() ?? "gwanghwamun");
    wanted.current = new URLSearchParams(window.location.search).get("shop"); // 현장 QR로 들어온 경우
    if (new URLSearchParams(window.location.search).get("ticket") === "1") setTk("1"); // 첫 화면의 티켓 인증 배너로 들어온 경우
  }, [setTk]);
  useEffect(() => {
    if (nick) setName(nick);
  }, [nick]);

  // 체험 화면 안에서는 점등 화면이 다음 장면을 가리지 않도록 4초 뒤 스스로 닫힌다
  useEffect(() => {
    if (!flash || !embed) return;
    const t = setTimeout(() => setFlash(false), 4000);
    return () => clearTimeout(t);
  }, [flash, embed]);

  // 체험 화면 안에서는 식대 청구·결제가 생기면 「내 예약」이 보이도록 내려 준다
  const billKey = data?.mine.map((m) => `${m.bill ?? ""}/${m.paid ? 1 : 0}`).join(",") ?? "";
  useEffect(() => {
    if (!embed || !/\d/.test(billKey)) return;
    const el = document.getElementById("my-reservation");
    // scrollIntoView 는 바깥 체험 화면까지 움직이므로 이 틀 안에서만 내린다
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: "smooth" });
  }, [embed, billKey]);

  // 조건이 맞는 순간: 골목 점등 화면
  useEffect(() => {
    if (!data) return;
    if (prevPhase.current === "open" && data.phase === "confirmed") {
      setFlash(true);
      setPick(null);
    }
    prevPhase.current = data.phase;
    if (wanted.current) {
      const s = data.shops.find((v) => v.id === wanted.current && v.canReserve);
      wanted.current = null;
      if (s && data.mine.length === 0) setPick(s);
    }
  }, [data]);

  if (!data || !cid) return <Shell title="앙코르 골목"><Loading error={error} /></Shell>;

  const run = async (a: Parameters<typeof act>[0]) => {
    setBusy(true);
    const e = await act(a);
    setMsg(e);
    await reload();
    setBusy(false);
    return !e;
  };

  const my = data.mine[0] as MineV | undefined;
  const shops = [...data.shops].sort(
    (a, b) => Number(b.lit) - Number(a.lit) || b.grows - a.grows || Number(b.closer) - Number(a.closer) || Number(b.pledged) - Number(a.pledged),
  );
  const waiting = data.phase === "open" && data.gauge.need === 0; // 조건은 맞았지만 마감 전
  // 확정 뒤에는 여는 가게와 안 여는 가게를 나눠 보여 준다
  // 예약할 수 없는 가게(오늘 안 여는 가게, 아직 참여 전인 가게)는 접어 두고, 누르면 펼친다
  const groups: { t: string; list: ShopV[]; fold?: boolean }[] =
    data.phase === "confirmed"
      ? [{ t: `영업 확정 ${shops.filter((s) => s.lit).length}곳`, list: shops.filter((s) => s.lit) }, { t: "이번엔 안 여는 가게", list: shops.filter((s) => !s.lit), fold: true }]
      : data.phase === "failed"
        ? [{ t: "이번 공연은 열지 않아요", list: shops }]
        : [{ t: "오늘 밤 열 수 있는 가게", list: shops.filter((s) => s.pledged) }, { t: "아직 참여 전인 가게", list: shops.filter((s) => !s.pledged), fold: true }];
  const why = (s: ShopV) =>
    my?.shopId === s.id ? "내 예약"
      : data.phase === "failed" ? "예약 마감"
        : data.closed ? "영업 종료"
        : !s.pledged ? "약정 전"
          : data.phase === "confirmed" && !s.lit ? "오늘은 안 열어요"
            : s.seatsLeft <= 0 ? "자리 마감"
              : my ? "예약은 1건만 가능" : "예약 불가";
  const ev = data.event;
  const kinds = ["전체", ...Array.from(new Set(data.shops.map((s) => s.kind)))];
  const NEAR = 10; // 분
  const nearCount = data.shops.filter((s) => s.walk != null && s.walk <= NEAR).length;

  const shareUrl = origin + withAlley("/audience");
  // 공유 글: 받는 사람이 "왜 지금 같이 가야 하는지"를 알 수 있게 내 예약·남은 팀 수·결제 조건을 담는다
  const mineNow = data.mine[0];
  const until = ev.openHours.split("~").pop()!.trim(); // "22:00 ~ 24:00" → "24:00"
  const hh = parseInt(until, 10);
  const late = hh === 24 || hh === 0 ? "밤 12시" : hh > 12 ? `밤 ${hh - 12}시` : `${hh}시`; // 친구에게 말하듯 "밤 12시"
  // 친구에게 보내는 말투로 쓴다. 안내문처럼 읽히지 않게 짧게, 한 줄에 한 가지만
  const shareText = (
    data.phase === "confirmed"
      ? [
          mineNow ? `나 오늘 공연 끝나고 ${mineNow.shopName} 예약해 놨어!` : "오늘 공연 끝나고 그냥 집에 가긴 아쉽잖아.",
          `${ev.alley} 원래 일찍 닫는 골목인데, 오늘은 가게 ${data.gauge.litCount}곳이 ${late}까지 열기로 확정됐대.`,
          mineNow ? "자리 아직 남았으니까 너도 와. 같이 먹자!" : "자리 남아 있을 때 하나 잡자. 같이 갈래?",
        ]
      : [
          mineNow ? `나 오늘 공연 끝나고 ${mineNow.shopName} 예약해 놨어!` : "오늘 공연 끝나고 뭐 해? 그냥 집에 가긴 아쉽잖아.",
          `${ev.alley} 원래 일찍 닫는 골목인데, 예약이 모이면 오늘만 ${late}까지 연대.`,
          data.gauge.need > 0 ? `지금 ${data.gauge.need}팀만 더 오면 확정이라, ${mineNow ? "너도 오면" : "우리가 하면"} 딱 채워져 ㅋㅋ` : "예약은 벌써 다 모여서 거의 확정이래.",
          `예약은 공짜고 밥값은 먹고 나서 내면 돼. ${mineNow ? "올 거지?" : "같이 가자!"}`,
        ]
  ).join("\n");

  return (
    <Shell title={ev.alley} sub={`${ev.venue} · ${ev.title} ${ev.endsAt} 종료 · ${ev.note}`}>
      <div className="flex flex-col gap-4">
        {data.phase !== "open" && (
          <HaechiGuide pose={data.phase === "confirmed" ? "idea" : "basic"} height={112} title={<h2 className="text-base font-extrabold">{data.closed ? "오늘 밤 영업이 끝났어요" : data.phase === "confirmed" ? "오늘 밤 골목이 켜졌어요" : "이번에는 조건이 맞지 않았어요"}</h2>}>
            <p className="text-sm leading-6 text-dim">
              {data.closed
                ? `가게 ${data.gauge.litCount}곳이 ${ev.openHours} 문을 열었고, 지금은 영업이 끝났습니다. 그래서 예약 버튼이 나오지 않습니다.`
                : data.phase === "confirmed"
                ? `가게 ${data.gauge.litCount}곳이 ${ev.openHours} 문을 엽니다. 예약한 분은 아래 입장 QR을 가게에서 보여 주세요.`
                : "예약은 모두 자동으로 취소됐고, 낸 돈은 없습니다. 그래서 지금은 예약 버튼이 나오지 않습니다."}
            </p>
            {data.phase === "failed" && !embed && <Link href="/demo" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">체험 화면에서 처음 상태로 되돌리기 <Icon name="arrow" /></Link>}
          </HaechiGuide>
        )}
        <Card glow={data.phase === "confirmed"}>
          <Gauge need={data.gauge.need} have={data.gauge.have} total={data.gauge.total} phase={data.phase} litCount={data.gauge.litCount} />
          <div className="mt-4">
            <Alley shops={data.shops} pending={waiting} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-sm leading-6 text-dim">
              <b className="text-ink">{ev.openHours}</b> {data.closed ? "문을 열었어요" : "문을 열어요"}
              <br />
              {data.phase === "open" ? `마감 ${ev.deadline}` : data.closed ? "오늘 밤 영업이 끝나 예약을 받지 않아요" : data.phase === "confirmed" ? "남은 자리를 예약할 수 있어요" : "예약은 모두 결제 없이 취소됐어요"}
            </p>
            <Btn kind="ghost" onClick={() => setSharing(true)} className="shrink-0"><Icon name="share" />공유하기</Btn>
          </div>
          {data.phase === "open" && <p className="mt-3 rounded-lg bg-ok/10 px-3 py-2 text-sm font-bold leading-6 text-ok">예약할 때 내는 돈 0원 · 카드 등록도 없어요</p>}
          {data.phase === "open" && data.gauge.need === 0 && data.gauge.moreNeed > 0 && (
            <p className="mt-2 text-sm text-glow2">가게 한 곳을 더 켜기까지 {data.gauge.moreNeed}팀</p>
          )}
        </Card>

        <Card glow={ticket}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold">🎭 오늘 티켓이 있나요?</h2>
              <p className="mt-0.5 text-sm leading-6 text-dim">{ticket ? "인증 완료 · 가게마다 서비스가 보여요" : "인증하면 가게가 고른 서비스를 받아요"}</p>
            </div>
            <Btn kind={ticket ? "ghost" : "main"} onClick={() => setTk(ticket ? null : "1")} className="shrink-0">{ticket ? "인증 취소" : "티켓 인증하기"}</Btn>
          </div>
          <p className="mt-2 text-xs leading-5 text-dim">예시 화면 · 예매사와 제휴 전이라 누르면 바로 인증됩니다.</p>
        </Card>

        <Notice text={msg} />

        {my && <div id="my-reservation" className="scroll-mt-4"><Mine my={my} data={data} origin={origin} busy={busy} run={run} cid={cid} onShare={() => setSharing(true)} />{my.ticket && my.perk && my.status !== "needs_move" && <p className="mt-2 rounded-xl border border-glow/50 bg-glow/10 px-3 py-2 text-sm"><b className="text-glow2">🎫 티켓 인증 혜택 · {my.perk}</b><span className="text-dim"> · 가게에서 티켓을 보여 주세요</span></p>}</div>}
        {data.cancelled.map((c) => (
          <Card key={c.id}>
            <Tag tone="bad">취소됨 · 결제 0원</Tag>
            <h2 className="mt-2 text-base font-bold">{c.shopName} · {c.party}명</h2>
            <p className="mt-1 text-sm text-dim">골목 조건이 맞지 않아 예약이 자동으로 취소됐어요. 낸 돈은 없습니다.</p>
          </Card>
        ))}

        {data.lighters.length > 0 && (
          <Card>
            <h2 className="mb-2 text-sm font-bold">골목을 켠 점등자<Help k="점등" /></h2>
            <div className="flex flex-wrap gap-1.5">
              {data.lighters.map((l, i) => (
                <Tag key={i} tone="glow"><Icon name="bulb" /> {l.nick} · 가게 {l.lit}곳</Tag>
              ))}
            </div>
          </Card>
        )}

        <div role="group" aria-label="음식 종류 고르기" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {nearCount > 0 && (
            <button type="button" aria-pressed={near} onClick={() => setNear(!near)} className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-base ${near ? "border-glow bg-glow font-extrabold text-[#1a1200]" : "border-glow/60 bg-panel font-bold text-glow2"}`}><Icon name="map" /> {`도보 ${NEAR}분 이내 ${nearCount}곳`}</button>
          )}
          {kinds.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-base ${kind === k ? "border-glow bg-glow font-extrabold text-[#1a1200]" : "border-line bg-panel font-medium text-dim hover:text-ink"}`}>{k}</button>
          ))}
        </div>

        <p className="rounded-xl border border-line bg-panel2/60 px-3 py-2 text-sm leading-6 text-dim">
          <b className="text-ink">실제 가게 · 제휴 전</b> — 이 골목에서 평소 일찍 닫는 실제 가게입니다(공개 영업시간 {REAL_SHOPS_AT} 확인). 아직 제휴 전이라 열겠다는 조건과 앙코르 세트는 시연용 가정이고, 여기서 한 예약은 가게에 전달되지 않습니다.{data.shops.some((s) => s.walk != null) && " 도보 시간과 거리는 공연장에서 가게까지 걷는 길을 따라 잰 값입니다(시속 4km 기준)."}
        </p>

        {groups.map((g) => ({ ...g, list: g.list.filter((s) => (kind === "전체" || s.kind === kind) && (!near || (s.walk != null && s.walk <= NEAR))).sort((a, b) => (near ? (a.walk ?? 99) - (b.walk ?? 99) : 0)) })).filter((g) => g.list.length > 0).map((g) => {
        const body = (
        <ul className="flex flex-col gap-3">
          {g.list.map((s) => (
            <li key={s.id}>
              <Card glow={s.lit && !waiting} className={(!s.pledged || (data.phase === "confirmed" && !s.lit)) && !s.pickup ? "opacity-60" : ""}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-lg font-extrabold">{s.name}</h3>
                      <Tag>{s.cat}</Tag>
                      {s.lit && <Tag tone="glow">{data.closed ? "영업 종료" : data.phase === "confirmed" ? "영업 확정" : "조건 충족 · 확정 대기"}</Tag>}
                      {s.pickup && <Tag tone="ok">포장 픽업</Tag>}
                    </div>
                    {s.addr && <p className="mt-1 text-sm text-dim">{s.addr}{s.closes && <> · 평소 <b className="text-ink">{s.closes}</b>에 닫는 가게</>}</p>}
                    {s.walk != null && <p className="mt-1 flex items-start gap-1 text-sm font-bold leading-6 text-ink"><span className="text-glow2"><Icon name="map" /></span><span>{ev.venue}에서 <span className="whitespace-nowrap">도보 {s.walk}분<span className="font-medium text-dim"> · {meters(s.walkM)}</span></span></span></p>}
                    <p className="mt-1.5 text-base font-bold leading-6">{s.menu} <span className="ml-1 whitespace-nowrap font-extrabold text-glow2">{won(s.menuPrice)}</span></p>
                    {s.perk && <p className={`mt-1 text-sm ${ticket ? "font-bold text-glow2" : "text-dim"}`}>🎫 {ticket ? "티켓 혜택" : "티켓 인증하면"} · {s.perk}</p>}
                    <p className="mt-1 text-sm text-dim">
                      {s.pledged ? <>남은 자리 <b className="text-ink">{s.seatsLeft}팀</b> · 예약 {s.count}팀</> : "아직 참여 전이에요"}
                    </p>
                  </div>
                  {s.canReserve && !my ? (
                    <Btn onClick={() => { setMsg(null); setPick(s); }} className={s.grows > 0 ? "pulse-glow shrink-0" : "shrink-0"}>예약하기</Btn>
                  ) : (
                    <span className="shrink-0 rounded-lg bg-panel2 px-2.5 py-1.5 text-xs font-medium text-dim">
                      {why(s)}
                    </span>
                  )}
                </div>
                {data.phase === "open" && !my && s.grows > 0 && (
                  <p className="mt-3 rounded-lg bg-glow/15 px-3 py-2 text-sm font-medium text-glow2">
                    <Icon name="flame" /> 여기 1팀만 예약하면 가게 {s.grows}곳이 열려요
                  </p>
                )}
                {data.phase === "open" && !my && s.grows === 0 && s.closer && (
                  <p className="mt-3 rounded-lg bg-panel2 px-3 py-2 text-sm text-glow2">여기 예약하면 골목이 열리기까지 1팀 줄어요</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
        );
        return g.fold ? (
          <details key={g.t} className="rounded-2xl border border-line bg-panel/60 px-4 py-2">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-base font-bold text-dim">{g.t} {g.list.length}곳<span className="text-sm font-medium text-glow2">펼쳐 보기</span></summary>
            <div className="mb-2 mt-3">{body}</div>
          </details>
        ) : (
          <div key={g.t} className="flex flex-col gap-3">
            <h2 className="mt-1 text-base font-bold text-dim">{g.t}{data.phase === "open" ? ` ${g.list.length}곳` : ""}</h2>
            {body}
          </div>
        );
        })}

        <Card>
          <h2 className="text-base font-bold">오늘 이 골목 주변 행사</h2>
          <Nearby data={events} alley={alley} max={3} title="오늘 열리는 실제 행사" />
        </Card>

        <p className="mt-2 text-center text-xs leading-5 text-dim">
          {ev.note}. 예약은 시연이라 가게에 전달되지 않고, 결제는 모두 모의 결제이며 실제로 청구되지 않아요.
          <br />
          <Link href="/sources" className="underline">데이터 출처 보기</Link>
        </p>
      </div>

      <ShareSheet open={sharing} onClose={() => setSharing(false)} text={shareText} url={shareUrl} />
      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick ? `${pick.name} 앙코르 예약` : ""}>
        {pick && (
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const n = name.trim() || "관객";
              if (await run({ type: "reserve", cid, nick: n, shopId: pick.id, party, ticket })) setPick(null);
            }}
          >
            {pick.walk != null && <p className="flex items-center gap-1.5 text-sm font-bold"><span className="text-glow2"><Icon name="map" /></span><span>{ev.venue}에서 <span className="whitespace-nowrap">도보 {pick.walk}분 · {meters(pick.walkM)}</span> <span className="font-medium text-dim">· {pick.addr}</span></span></p>}
            <section aria-label="메뉴판" className="rounded-xl border border-line bg-panel2/60 p-3">
              <h3 className="text-sm font-bold">메뉴판</h3>
              {pick.menus.filter((m) => m.main).map((m) => (
                <div key={m.name} className="mt-2 rounded-lg bg-glow/10 px-3 py-2.5">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-base font-extrabold"><span className="mr-1.5 rounded-full bg-glow/25 px-2 py-0.5 text-xs font-bold text-glow2">앙코르 세트</span>{m.name}</span>
                    <span className="shrink-0 text-base font-extrabold tabular-nums text-glow2">{won(m.price)}</span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-dim">예약 손님용 세트입니다. 구성과 가격은 사장님이 정하며, 지금 값은 시연용 가정입니다.</p>
                </div>
              ))}
              <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 text-xs font-bold text-dim">
                <span>이 가게의 메뉴</span>
                {pick.menus.some((m) => !m.main) && <span className="font-medium">지도 서비스 공개 정보 · {data.menusAt} 확인</span>}
              </p>
              {pick.menus.some((m) => !m.main) ? (
                <ul className="mt-1 flex flex-col divide-y divide-line/70">
                  {pick.menus.filter((m) => !m.main).map((m) => (
                    <li key={m.name} className="flex items-baseline justify-between gap-3 py-2">
                      <span className="text-sm">{m.name}</span>
                      <span className="shrink-0 text-sm tabular-nums text-dim">{won(m.price)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-dim">지도 서비스에 공개된 메뉴 정보가 없는 가게입니다.</p>
              )}
              <p className="mt-1 text-xs leading-5 text-dim">메뉴는 가게에 도착해서 고르면 됩니다. 예약할 때는 인원만 정합니다. 실제 가격은 가게에서 달라질 수 있습니다.</p>
            </section>
            {pick.perk && <p className={`text-sm ${ticket ? "font-bold text-glow2" : "text-dim"}`}>🎫 {ticket ? `티켓 혜택 · ${pick.perk}` : `티켓 인증하면 · ${pick.perk}`}</p>}
            <div className="flex items-center justify-between">
              <span className="text-base font-bold">몇 명이 오세요?</span>
              <Stepper value={party} set={setParty} min={1} max={8} label="인원" />
            </div>
            <p className="-mt-2 text-sm text-dim">{ev.openHours} 사이에 오시면 됩니다. 인원은 가게에 도착하기 전까지 바꿀 수 있어요.</p>
            <div className="rounded-xl bg-panel2 p-3 text-sm">
              <div className="flex justify-between"><span className="text-dim">예약할 때 내는 돈<Help k="예약금" /></span><b className="text-ok">{won(party * data.deposit)}</b></div>
              <ul className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-sm leading-6">
                <li><b className="text-ok">예약할 때는 카드 등록도 결제도 없어요.</b> 식대는 식사한 뒤, 사장님이 청구하면 이 화면에서 결제합니다.</li>
                <li>{data.phase === "open" ? "확정 전에는 언제든 취소할 수 있어요. " : ""}<b>확정된 뒤에는 꼭 와 주세요.</b> 가게가 이 예약을 믿고 문을 엽니다. 못 오게 되면 공연 시작 전까지 취소해 주세요.</li>
              </ul>
              <details className="mt-2 text-xs leading-5 text-dim">
                <summary className="cursor-pointer font-bold underline underline-offset-2">자세히 보기</summary>
                <p className="mt-1.5">{data.phase === "open" ? "조건이 안 맞아 골목이 열리지 않으면 예약은 자동으로 취소됩니다." : "이 골목은 이미 영업이 확정됐습니다."} 확정된 예약은 공연이 시작되기 전까지 취소할 수 있고, 그 뒤 연락 없이 오지 않으면 노쇼로 기록됩니다. 시범 기간에는 보증금이 없습니다. 노쇼 2번째는 경고, 3번째부터는 다음 예약에 보증금을 겁니다(금액은 시범 운영 결과로 정합니다).</p>
              </details>
            </div>
            <Notice text={msg} />
            <Btn type="submit" disabled={busy}>{data.phase === "open" ? "0원으로 예약하기" : "예약하기"}</Btn>
          </form>
        )}
      </Sheet>

      {flash && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-white/95 p-6" onClick={() => setFlash(false)}>
          <div className="rise w-full max-w-sm text-center">
            <p className="text-6xl text-glow"><Icon name="bulb" /></p>
            <h2 className="mt-3 text-3xl font-extrabold text-glow2">골목에 불이 켜졌어요</h2>
            <p className="mt-2 text-sm text-dim">{ev.alley} · 가게 {data.gauge.litCount}곳이 {ev.openHours} 문을 열어요</p>
            <div className="mt-6"><Alley shops={data.shops} big /></div>
            <Btn className="mt-8 w-full" onClick={() => setFlash(false)}>확인</Btn>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Mine({ my, data, origin, busy, run, cid, onShare }: { my: MineV; data: AudienceView; origin: string; busy: boolean; cid: string; onShare: () => void; run: (a: Parameters<typeof act>[0]) => Promise<boolean> }) {
  const openShops = data.shops.filter((s) => s.lit && s.seatsLeft > 0);
  const [ask, setAsk] = useState(false); // 확정 예약 취소는 한 번 더 묻는다

  if (my.status === "needs_move")
    return (
      <Card>
        <Tag tone="bad">가게 변경 필요</Tag>
        <h2 className="mt-2 text-base font-bold">{josa(my.shopName, "은/는")} 이번에 열지 않아요</h2>
        <p className="mt-1 text-sm text-dim">문을 여는 가게로 옮길 수 있어요. 낸 돈은 없습니다.</p>
        <div className="mt-3 flex flex-col gap-2">
          {openShops.map((s) => (
            <Btn key={s.id} kind="ghost" disabled={busy} onClick={() => run({ type: "move", cid, resId: my.id, shopId: s.id })}>
              {josa(s.name, "으로/로")} 옮기기 · 남은 자리 {s.seatsLeft}팀
            </Btn>
          ))}
          {openShops.length === 0 && <p className="text-sm text-dim">남은 자리가 있는 가게가 없어요.</p>}
          <Btn kind="danger" disabled={busy} onClick={() => run({ type: "cancel", cid, resId: my.id })}>예약 취소</Btn>
        </div>
      </Card>
    );

  if (my.status === "held")
    return (
      <Card>
        <Tag tone="glow">예약 완료 · 낸 돈 0원</Tag>
        <h2 className="mt-2 text-base font-bold">{my.shopName} · {my.party}명 <span className="ml-1 text-xs font-normal text-dim">예약번호 {my.no}</span></h2>
        <p className="mt-1 text-sm text-dim">
          {data.gauge.need > 0 ? `골목이 켜지려면 ${data.gauge.need}팀이 더 필요해요. 일행에게 공유하면 더 빨리 켜져요.` : `조건이 맞았어요. 마감(${data.event.deadline}) 때 가게 ${data.gauge.litCount}곳이 함께 확정돼요.`}
        </p>
        {my.lit > 0 && <p className="mt-2 text-sm font-bold text-glow2"><Icon name="bulb" /> 내 예약으로 가게 {my.lit}곳의 조건이 맞았어요</p>}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-panel2 px-3 py-2">
          <span className="text-sm font-bold">인원 바꾸기</span>
          <Stepper value={my.party} set={(n) => { if (!busy) run({ type: "party", cid, resId: my.id, party: n }); }} min={1} max={8} label="인원" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Btn disabled={busy} onClick={onShare}><Icon name="share" />일행에게 공유</Btn>
          <Btn kind="ghost" disabled={busy} onClick={() => run({ type: "cancel", cid, resId: my.id })}>예약 취소</Btn>
        </div>
      </Card>
    );

  // 확정된 예약: 입장권과 식대 정산
  return (
    <Card glow>
      <div className="flex flex-wrap items-center gap-1.5">
        <Tag tone="glow">예약 확정</Tag>
        {my.lit > 0 && <Tag tone="glow"><Icon name="bulb" /> 점등자</Tag>}
        {my.checkedIn && <Tag tone="ok">입장 완료</Tag>}
      </div>
      <h2 className="mt-2 text-base font-bold">{my.shopName} · {my.party}명 · {data.event.openHours}</h2>
      <p className="text-xs text-dim">예약번호 <b className="text-ink tabular-nums">{my.no}</b> · 가게에서 이 번호로 확인해요</p>
      {my.movedFrom && <p className="text-xs text-dim">{my.movedFrom}에서 옮긴 예약</p>}
      <p className="mt-1 text-sm text-dim">{my.deposit > 0 ? `예약금 ${won(my.deposit)} 결제됨 (모의)` : "예약금 없이 확정됐어요. 식대는 식사 뒤, 사장님이 청구하면 이 화면에서 냅니다."}</p>
      {!my.checkedIn && my.bill == null && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-panel2 px-3 py-2">
          <span className="text-sm font-bold">인원 바꾸기<span className="ml-1.5 text-xs font-normal text-dim">도착 전까지</span></span>
          <Stepper value={my.party} set={(n) => { if (!busy) run({ type: "party", cid, resId: my.id, party: n }); }} min={1} max={8} label="인원" />
        </div>
      )}

      {my.canCancel ? (
        <div className="mt-3 rounded-xl border border-line px-3 py-2.5 text-sm">
          {ask ? (
            <>
              <p className="font-bold">정말 취소할까요?</p>
              <p className="mt-1 text-xs leading-5 text-dim">공연이 시작되기 전이라 기록 없이 취소됩니다. 자리는 다른 손님에게 다시 열려요.</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Btn kind="danger" disabled={busy} onClick={async () => { await run({ type: "cancel", cid, resId: my.id }); setAsk(false); }}>예약 취소하기</Btn>
                <Btn kind="ghost" disabled={busy} onClick={() => setAsk(false)}>그대로 둘게요</Btn>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs leading-5 text-dim">못 오게 됐나요? <b className="text-ink">공연 시작 전까지</b>는 취소할 수 있어요.</span>
              <button type="button" disabled={busy} onClick={() => setAsk(true)} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-line bg-panel2 px-4 text-sm font-medium">못 가요</button>
            </div>
          )}
        </div>
      ) : !my.checkedIn && my.bill == null && my.started ? (
        <p className="mt-3 rounded-xl bg-panel2 px-3 py-2 text-xs leading-5 text-dim">공연이 시작돼 취소는 닫혔어요. 못 오시면 가게에 꼭 알려 주세요. 연락 없이 안 오면 노쇼로 기록됩니다.</p>
      ) : null}

      {my.paid ? (
        <div className="mt-3 rounded-xl bg-night/60 p-3 text-sm">
          <p className="font-bold text-ok">식대 정산 완료</p>
          <Row k="식대" v={won(my.bill ?? 0)} />
          {my.deposit > 0 && <Row k="예약금 차감" v={`- ${won(my.deposit)}`} />}
          <Row k="오늘 결제" v={won(my.due ?? 0)} strong />
        </div>
      ) : my.bill != null ? (
        <div className="mt-3 rounded-xl bg-night/60 p-3 text-sm">
          <p className="font-bold">식대가 청구됐어요</p>
          <Row k="식대" v={won(my.bill)} />
          {my.deposit > 0 && <Row k="예약금 차감" v={`- ${won(my.deposit)}`} />}
          <Row k="결제할 금액" v={won(my.due ?? 0)} strong />
          <Btn className="mt-3 w-full" disabled={busy} onClick={() => run({ type: "pay", cid, resId: my.id })}>{won(my.due ?? 0)} 결제하기 (모의)</Btn>
        </div>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-2">
          {origin && <Qr text={origin + withAlley(`/owner?checkin=${my.id}`)} />}
          <p className="text-center text-xs text-dim">가게에서 이 QR을 보여 주세요. 식사 뒤 이 화면에서 식대를 결제해요.</p>
        </div>
      )}
    </Card>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`mt-1 flex justify-between ${strong ? "border-t border-line pt-2 text-base font-bold" : "text-dim"}`}>
      <span>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}
