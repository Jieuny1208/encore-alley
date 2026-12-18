"use client";
import { HaechiGuide } from "@/components/haechi";
import { ShareSheet } from "@/components/share";
import Link from "next/link";
import { Help } from "@/components/term";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Alley, Btn, Card, Gauge, Loading, Notice, Qr, Sheet, Shell, Stepper, Tag } from "@/components/ui";
import { act, currentAlley, newId, useLive, useRole, useStored, withAlley, won } from "@/lib/client";
import { Nearby, useEvents } from "@/components/nearby";
import type { AudienceView } from "@/lib/views";

type ShopV = AudienceView["shops"][number];
type MineV = AudienceView["mine"][number];

export default function AudiencePage() {
  useRole("audience");
  const [cid, , ready] = useStored("encore.cid", newId);
  const [nick, setNick] = useStored("encore.nick");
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
  const prevPhase = useRef<string | null>(null);
  const wanted = useRef<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setAlley(currentAlley() ?? "gwanghwamun");
    wanted.current = new URLSearchParams(window.location.search).get("shop"); // 현장 QR로 들어온 경우
  }, []);
  useEffect(() => {
    if (nick) setName(nick);
  }, [nick]);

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
  const ev = data.event;

  const shareUrl = origin + withAlley("/audience");
  const shareText = data.gauge.need > 0 ? `${ev.alley} 불 켜기까지 ${data.gauge.need}팀! 공연 끝나고 같이 가요.` : `${ev.alley}에 불이 켜졌어요. 공연 끝나고 같이 가요.`;

  return (
    <Shell title={ev.alley} sub={`${ev.venue} · ${ev.title} ${ev.endsAt} 종료 · ${ev.note}`}>
      <div className="flex flex-col gap-4">
        {data.phase !== "open" && (
          <HaechiGuide pose={data.phase === "confirmed" ? "idea" : "basic"} height={112} title={<h2 className="text-base font-extrabold">{data.phase === "confirmed" ? "오늘 밤 골목이 켜졌어요" : "이번에는 조건이 맞지 않았어요"}</h2>}>
            <p className="text-sm leading-6 text-dim">
              {data.phase === "confirmed"
                ? `가게 ${data.gauge.litCount}곳이 ${ev.openHours} 문을 엽니다. 예약한 분은 아래 입장 QR을 가게에서 보여 주세요.`
                : "걸어 둔 예약금은 결제되지 않고 모두 취소됐습니다. 그래서 지금은 예약 버튼이 나오지 않습니다."}
            </p>
            {data.phase === "failed" && <Link href="/demo" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-glow2 hover:underline">체험 화면에서 처음 상태로 되돌리기 <Icon name="arrow" /></Link>}
          </HaechiGuide>
        )}
        <Card glow={data.phase === "confirmed"}>
          <Gauge need={data.gauge.need} have={data.gauge.have} total={data.gauge.total} phase={data.phase} litCount={data.gauge.litCount} />
          <div className="mt-4">
            <Alley shops={data.shops} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-xs text-dim">
              {ev.alley} · {ev.openHours} 연장영업
              <br />
              {data.phase === "open" ? `확정 마감: ${ev.deadline}` : data.phase === "confirmed" ? "확정된 가게의 남은 자리를 예약할 수 있어요" : "예약은 모두 미결제로 취소됐어요"}
            </p>
            <Btn kind="ghost" onClick={() => setSharing(true)} className="shrink-0"><Icon name="share" />공유하기</Btn>
          </div>
          {data.phase === "open" && data.gauge.need === 0 && data.gauge.moreNeed > 0 && (
            <p className="mt-2 text-xs text-glow2">가게 한 곳을 더 켜기까지 {data.gauge.moreNeed}팀</p>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-bold">오늘 이 골목 주변 행사</h2>
          <p className="mt-0.5 text-xs text-dim">이 행사를 보고 나오는 관객이 앙코르 골목의 손님입니다.</p>
          <Nearby data={events} alley={alley} max={3} title="오늘 열리는 실제 행사" />
        </Card>

        <Notice text={msg} />

        {my && <Mine my={my} data={data} origin={origin} busy={busy} run={run} cid={cid} />}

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

        <h2 className="mt-1 text-sm font-bold text-dim">{data.phase === "confirmed" ? "오늘 밤 여는 가게" : "오늘 밤 열 수 있는 가게"}</h2>
        <ul className="flex flex-col gap-3">
          {shops.map((s) => (
            <li key={s.id}>
              <Card glow={s.lit} className={!s.pledged && !s.pickup ? "opacity-60" : ""}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-base font-bold">{s.name}</h3>
                      <Tag>{s.kind}</Tag>
                      {s.lit && <Tag tone="glow">{data.phase === "confirmed" ? "영업 확정" : "조건 충족"}</Tag>}
                      {s.pickup && <Tag tone="ok">포장 픽업</Tag>}
                    </div>
                    <p className="mt-1 text-sm text-dim">{s.menu} · {won(s.menuPrice)}</p>
                    <p className="mt-1 text-xs text-dim">
                      {s.pledged ? `예약 ${s.count}팀 · 남은 자리 ${s.seatsLeft}팀` : "아직 약정 전이에요"}
                    </p>
                  </div>
                  {s.canReserve && !my ? (
                    <Btn onClick={() => { setMsg(null); setPick(s); }} className={s.grows > 0 ? "pulse-glow shrink-0" : "shrink-0"}>예약하기</Btn>
                  ) : (
                    <span className="shrink-0 rounded-lg bg-panel2 px-2.5 py-1.5 text-xs font-medium text-dim">
                      {my ? (my.shopId === s.id ? "내 예약" : "이미 예약함") : data.phase === "failed" ? "예약 마감" : !s.pledged ? "약정 전" : s.seatsLeft <= 0 ? "자리 마감" : "예약 불가"}
                    </span>
                  )}
                </div>
                {data.phase === "open" && s.grows > 0 && (
                  <p className="mt-3 rounded-lg bg-glow/15 px-3 py-2 text-sm font-medium text-glow2">
                    <Icon name="flame" /> 점화 추천 · 여기 1팀만 예약하면 가게 {s.grows}곳에 불이 켜져요
                  </p>
                )}
                {data.phase === "open" && s.grows === 0 && s.closer && (
                  <p className="mt-3 rounded-lg bg-panel2 px-3 py-2 text-sm text-glow2">점화 추천 · 여기 예약하면 골목 점등이 1팀 가까워져요</p>
                )}
              </Card>
            </li>
          ))}
        </ul>

        <p className="mt-2 text-center text-[0.6875rem] leading-5 text-dim">
          {ev.note}. 결제는 모두 모의 결제이며 실제로 청구되지 않아요.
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
              setNick(n);
              if (await run({ type: "reserve", cid, nick: n, shopId: pick.id, party })) setPick(null);
            }}
          >
            <p className="text-sm text-dim">{pick.menu} · {won(pick.menuPrice)}</p>
            <label className="flex flex-col gap-1.5 text-sm">
              별명
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={12} placeholder="점등자 기록에 보여요" className="min-h-11 rounded-xl border border-line bg-night px-3 text-base" />
            </label>
            <div className="flex items-center justify-between">
              <span className="text-sm">인원</span>
              <Stepper value={party} set={setParty} min={1} max={8} label="인원" />
            </div>
            <div className="rounded-xl bg-panel2 p-3 text-sm">
              <div className="flex justify-between"><span className="text-dim">예약금 (1인 {won(data.deposit)})<Help k="예약금" /></span><b>{won(party * data.deposit)}</b></div>
              <p className="mt-2 text-xs leading-5 text-dim">
                {data.phase === "open"
                  ? "지금은 결제되지 않아요. 골목 영업이 확정될 때만 결제되고, 무산되면 자동 취소돼요."
                  : "영업이 확정된 가게예요. 예약하면 예약금이 바로 결제돼요."}{" "}
                예약금은 식대를 앱으로 결제할 때 그대로 빠져요.
              </p>
            </div>
            <Notice text={msg} />
            <Btn type="submit" disabled={busy}>{data.phase === "open" ? "결제예약 하기 (모의)" : "예약하고 결제 (모의)"}</Btn>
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

function Mine({ my, data, origin, busy, run, cid }: { my: MineV; data: AudienceView; origin: string; busy: boolean; cid: string; run: (a: Parameters<typeof act>[0]) => Promise<boolean> }) {
  const openShops = data.shops.filter((s) => s.lit && s.seatsLeft > 0);

  if (my.status === "needs_move")
    return (
      <Card>
        <Tag tone="bad">가게 변경 필요</Tag>
        <h2 className="mt-2 text-base font-bold">{my.shopName}은 이번에 열지 않아요</h2>
        <p className="mt-1 text-sm text-dim">예약금은 결제되지 않았어요. 문을 여는 가게로 옮길 수 있어요.</p>
        <div className="mt-3 flex flex-col gap-2">
          {openShops.map((s) => (
            <Btn key={s.id} kind="ghost" disabled={busy} onClick={() => run({ type: "move", cid, resId: my.id, shopId: s.id })}>
              {s.name}로 옮기기 · 남은 자리 {s.seatsLeft}팀
            </Btn>
          ))}
          {openShops.length === 0 && <p className="text-sm text-dim">남은 자리가 있는 가게가 없어요.</p>}
          <Btn kind="danger" disabled={busy} onClick={() => run({ type: "cancel", cid, resId: my.id })}>예약 취소 (미결제)</Btn>
        </div>
      </Card>
    );

  if (my.status === "held")
    return (
      <Card>
        <Tag tone="glow">결제예약 완료 · 아직 미결제</Tag>
        <h2 className="mt-2 text-base font-bold">{my.shopName} · {my.party}명</h2>
        <p className="mt-1 text-sm text-dim">
          {data.gauge.need > 0 ? `골목이 켜지려면 ${data.gauge.need}팀이 더 필요해요. 일행에게 공유해 보세요.` : "조건이 맞았어요. 마감 시각에 확정돼요."}
        </p>
        {my.lit > 0 && <p className="mt-2 text-sm font-bold text-glow2"><Icon name="bulb" /> 내 예약으로 가게 {my.lit}곳이 켜졌어요</p>}
        <Btn kind="ghost" className="mt-3 w-full" disabled={busy} onClick={() => run({ type: "cancel", cid, resId: my.id })}>예약 취소</Btn>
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
      {my.movedFrom && <p className="text-xs text-dim">{my.movedFrom}에서 옮긴 예약</p>}
      <p className="mt-1 text-sm text-dim">예약금 {won(my.deposit)} 결제됨 (모의)</p>

      {my.paid ? (
        <div className="mt-3 rounded-xl bg-night/60 p-3 text-sm">
          <p className="font-bold text-ok">식대 정산 완료</p>
          <Row k="식대" v={won(my.bill ?? 0)} />
          <Row k="예약금 차감" v={`- ${won(my.deposit)}`} />
          <Row k="오늘 결제" v={won(my.due ?? 0)} strong />
        </div>
      ) : my.bill != null ? (
        <div className="mt-3 rounded-xl bg-night/60 p-3 text-sm">
          <p className="font-bold">식대가 청구됐어요</p>
          <Row k="식대" v={won(my.bill)} />
          <Row k="예약금 차감" v={`- ${won(my.deposit)}`} />
          <Row k="결제할 금액" v={won(my.due ?? 0)} strong />
          <Btn className="mt-3 w-full" disabled={busy} onClick={() => run({ type: "pay", cid, resId: my.id })}>{won(my.due ?? 0)} 결제하기 (모의)</Btn>
        </div>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-2">
          {origin && <Qr text={origin + withAlley(`/owner?checkin=${my.id}`)} />}
          <p className="text-center text-xs text-dim">가게에서 이 QR을 보여 주세요. 식사 뒤 이 화면에서 식대를 결제하면 예약금이 빠져요.</p>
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
