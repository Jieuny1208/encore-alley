"use client";
import { PERKS } from "@/lib/engine";
import { HaechiGuide } from "@/components/haechi";
import { useEffect, useRef, useState } from "react";
import { Help } from "@/components/term";
import { Btn, Card, Loading, Notice, Qr, Shell, Stepper, Tag } from "@/components/ui";
import { act, currentAlley, man, useLive, useRole, useStored, withAlley, won } from "@/lib/client";
import type { AudienceView, OwnerView } from "@/lib/views";
import { ProfitCalc } from "@/components/calc";
import { ShareSheet } from "@/components/share";
import { josa } from "@/lib/josa";
import { Icon } from "@/components/icons";

export default function OwnerPage() {
  useRole("owner");
  const [shopId, setShopId, ready] = useStored("encore.shop" + (currentAlley() ? "." + currentAlley() : ""));
  // 체험 화면은 ?shop= 으로 가게를 정해 연다. 직접 다른 가게를 고르면 그때부터는 고른 가게를 따른다
  const [linked, setLinked] = useState<string | null>(null);
  useEffect(() => setLinked(new URLSearchParams(window.location.search).get("shop")), []);
  if (!ready) return <Shell title="사장님 화면"><Loading /></Shell>;
  const id = linked ?? shopId;
  return id ? <Board shopId={id} leave={() => { setLinked(null); setShopId(null); }} /> : <PickShop pick={(v) => { setLinked(null); setShopId(v); }} />;
}

function PickShop({ pick }: { pick: (id: string) => void }) {
  const { data, error } = useLive<AudienceView>("role=audience&cid=");
  return (
    <Shell title="사장님 화면" sub={data ? `${data.event.alley} · 내 가게를 골라 주세요` : "내 가게를 골라 주세요"}>
      {!data ? (
        <Loading error={error} />
      ) : (
        <ul className="flex flex-col gap-2">
          <li className="mb-2">
            <HaechiGuide pose="sit" height={104} title={<h2 className="text-base font-extrabold">사장님, 가게를 골라 주세요</h2>}>
              <p className="text-sm leading-6 text-dim">가게를 고르면 예약 건수별 실수령을 보여 주는 손익 카드와, 「이 정도 모이면 열게요」를 정하는 약정 보드가 열립니다.</p>
              <p className="mt-1 text-xs leading-5 text-dim">목록은 이 골목의 실제 가게(제휴 전)이고, 약정 상태는 시연용 가정입니다.</p>
            </HaechiGuide>
          </li>
          {data.shops.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => pick(s.id)} className="flex min-h-14 w-full items-center justify-between rounded-2xl border border-line bg-panel px-4 text-left">
                <span className="min-w-0 py-2"><span className="block font-bold">{s.name} <span className="ml-1 text-xs font-normal text-dim">{s.cat}</span></span>{s.addr && <span className="block text-xs text-dim">{s.addr}{s.closes && ` · 평소 ${s.closes}까지`}</span>}</span>
                {!s.pledged ? <Tag>약정 전</Tag> : data.phase === "confirmed" ? (s.lit ? <Tag tone="glow">영업 확정</Tag> : <Tag>미확정</Tag>) : data.phase === "failed" ? <Tag>무산</Tag> : s.lit ? <Tag tone="glow">조건 충족</Tag> : <Tag tone="ok">약정 중</Tag>}
              </button>
            </li>
          ))}
          <p className="mt-2 text-center text-xs text-dim">시연용이라 로그인 없이 가게를 고릅니다. 실제 서비스에서는 점주 인증을 거쳐요.</p>
        </ul>
      )}
    </Shell>
  );
}

function Board({ shopId, leave }: { shopId: string; leave: () => void }) {
  const { data, error, reload } = useLive<OwnerView>(`role=owner&shop=${shopId}`);
  const [n, setN] = useState(2);
  const [x, setX] = useState(2);
  const [menu, setMenu] = useState("");
  const [price, setPrice] = useState("");
  const [perk, setPerk] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");
  const [bills, setBills] = useState<Record<string, string>>({});
  const [inviting, setInviting] = useState(false); // 옆 가게 초대 창
  const loaded = useRef(false);
  const checkin = useRef<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    checkin.current = new URLSearchParams(window.location.search).get("checkin"); // 관객 입장 QR
  }, []);

  const run = async (a: Parameters<typeof act>[0], done?: string) => {
    setBusy(true);
    const e = await act(a);
    setMsg(e);
    setOk(e ? null : (done ?? null));
    await reload();
    setBusy(false);
  };

  // 저장된 약정 조건으로 입력 칸을 한 번 채운다
  useEffect(() => {
    if (!data || loaded.current) return;
    loaded.current = true;
    setN(data.shop.pledge?.n ?? 2);
    setX(data.shop.pledge?.x ?? Math.max(2, data.card.recommendX));
    setMenu(data.shop.menu);
    setPrice(String(data.shop.menuPrice));
    setPerk(data.shop.perk);
  }, [data]);

  useEffect(() => {
    if (!data || !checkin.current) return;
    const id = checkin.current;
    checkin.current = null;
    if (data.reservations.some((r) => r.id === id && r.status === "confirmed" && !r.checkedIn)) run({ type: "checkin", shopId, resId: id }, "입장을 확인했어요.");
    else if (!data.reservations.some((r) => r.id === id)) setMsg("이 가게의 예약이 아니에요.");
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !data) return <Shell title="사장님 화면"><Loading error={error} /><Btn kind="ghost" onClick={leave}>가게 다시 고르기</Btn></Shell>;
  if (!data) return <Shell title="사장님 화면"><Loading /></Shell>;

  const { shop, card } = data;
  const open = data.phase === "open";
  const changed = !shop.pledge || shop.pledge.n !== n || shop.pledge.x !== x || menu !== shop.menu || Number(price) !== shop.menuPrice || perk !== shop.perk;
  const status =
    data.phase === "confirmed"
      ? data.inBundle && data.closed ? { t: "오늘 밤 영업 종료", d: `${data.event.openHours} · 가게 ${data.litCount}곳이 함께 열었어요. 아래에서 정산을 확인하세요.`, glow: false } : data.inBundle ? { t: "연장영업 확정", d: `${data.event.openHours} · 가게 ${data.litCount}곳이 함께 열어요`, glow: true } : { t: "이번에는 열지 않아요", d: "조건이 맞지 않아 묶음에서 빠졌어요. 들어온 예약은 자동으로 취소됐어요.", glow: false }
      : data.phase === "failed"
        ? { t: "이번 공연은 무산됐어요", d: "골목 조건이 맞지 않아 예약이 모두 자동으로 취소됐어요.", glow: false }
        : !shop.pledge
          ? { t: "아직 약정 전이에요", d: "아래에서 조건을 정하면 관객 예약을 받을 수 있어요.", glow: false }
          : data.inBundle
            ? { t: "조건 충족 · 확정 대기", d: `마감(${data.event.deadline}) 때 가게 ${data.litCount}곳이 함께 확정돼요.`, glow: true }
            : { t: "조건을 기다리는 중", d: `예약 ${data.count}/${shop.pledge.x}팀 · 함께 여는 가게 ${data.litCount}/${shop.pledge.n}곳`, glow: false };

  return (
    <Shell title={shop.name} sub={`사장님 화면 · ${data.event.venue} ${data.event.title}`}>
      <div className="flex flex-col gap-4">
        <Card glow={status.glow} className="order-1">
          <h2 className={`text-xl font-extrabold ${status.glow ? "text-glow2" : ""}`}>{status.t}</h2>
          <p className="mt-1 text-sm text-dim">{status.d}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Stat k="내 가게 예약" v={`${data.count}팀`} />
            <Stat k="약정한 가게" v={`${data.pledgedCount}/${data.shopCount}곳`} />
            <Stat k="조건 맞은 가게" v={`${data.litCount}곳`} />
          </div>
        </Card>

        {/* 옆 가게 초대: 여러 가게가 같이 열어야 성사되므로, 약정한 사장님이 이웃 가게에 직접 권할 수 있게 한다 */}
        {shop.pledge && data.phase === "open" && (
          <Card className="order-1">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold">옆 가게 사장님 초대하기</h2>
                <p className="mt-1 text-sm leading-6 text-dim">
                  함께 여는 가게가 <b className="text-ink">{shop.pledge.n}곳</b> 모여야 내 가게도 열려요. 지금 약정한 가게는 {data.pledgedCount}곳입니다. 이웃 사장님께 초대 글을 보내 보세요.
                </p>
              </div>
              <Btn onClick={() => setInviting(true)}><Icon name="share" /> 초대 글 보내기</Btn>
            </div>
          </Card>
        )}
        <ShareSheet
          open={inviting}
          onClose={() => setInviting(false)}
          url={origin + withAlley("/owner")}
          text={[
            `사장님, ${data.event.venue} 공연 있는 날 밤에 우리 골목 같이 열어 보실래요?`,
            `「앙코르 골목」이라는 건데, 예약이 미리 모인 날만 여는 거라 손님 없이 불만 켜 둘 일이 없어요.`,
            `저희 ${josa(shop.name, "은/는")} 가게 ${shop.pledge?.n ?? 2}곳이 같이 열고 예약이 ${shop.pledge?.x ?? 2}팀 넘으면 열기로 했어요. 지금 ${data.pledgedCount}곳이 약정했고요.`,
            `조건은 사장님이 직접 정하시면 되고, 안 맞는 날은 안 여셔도 돼요. 아래에서 가게 고르고 손익부터 한번 보세요.`,
          ].join("\n")}
        />

        <div className="order-1 flex flex-col gap-2 empty:hidden">
          <Notice text={msg} />
          <Notice text={ok} tone="ok" />
        </div>

        {data.relax.length > 0 && (
          <Card glow className="order-1">
            <Tag tone="glow">문턱 완화 제안</Tag>
            <p className="mt-2 text-sm">조건을 한 단계만 낮추면 지금 바로 내 가게가 묶음에 들어가요.</p>
            <div className="mt-3 flex flex-col gap-2">
              {data.relax.map((r) => (
                <Btn
                  key={r.field}
                  disabled={busy}
                  onClick={() => {
                    const p = { n: r.field === "n" ? r.to : shop.pledge!.n, x: r.field === "x" ? r.to : shop.pledge!.x };
                    setN(p.n);
                    setX(p.x);
                    run({ type: "pledge", shopId, ...p }, "조건을 낮췄어요.");
                  }}
                >
                  {r.field === "n" ? `함께 여는 가게 ${shop.pledge!.n}곳 → ${r.to}곳으로 낮추기` : `내 가게 예약 ${shop.pledge!.x}팀 → ${r.to}팀으로 낮추기`}
                </Btn>
              ))}
            </div>
          </Card>
        )}

        <Card className="order-3">
          <h2 className="text-sm font-bold">손익 카드 · 연장영업 2시간<Help k="실수령" /></h2>
          <p className="mt-1 text-xs leading-5 text-dim">실수령을 두 기준으로 나란히 보여 드려요. <b className="text-ink">메뉴만 주문</b>은 1팀이 내 앙코르 메뉴 {won(card.ticket)} 하나만 주문한다고 본 가장 적은 값, <b className="text-ink">상권 평균</b>은 추가 주문까지 포함된 건당 결제액 {won(card.areaTicket)}으로 본 값이에요.</p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-dim"><th className="pb-1 font-normal">예약</th><th className="pb-1 text-right font-normal">메뉴만 주문</th><th className="pb-1 text-right font-normal">상권 평균</th></tr>
            </thead>
            <tbody>
              {card.rows.map((r) => (
                <tr key={r.teams} className={`border-t border-line ${r.teams === Math.min(data.count, 4) ? "bg-panel2 font-bold" : ""}`}>
                  <td className="py-2 pl-1">{r.teams}팀{r.teams === Math.min(data.count, 4) && <span className="ml-1 text-xs text-glow2">지금</span>}</td>
                  <td className={`py-2 text-right tabular-nums ${r.net >= 0 ? "text-ok" : "text-bad"}`}>{man(r.net)}</td>
                  <td className={`py-2 pr-1 text-right tabular-nums ${r.area >= 0 ? "text-ok" : "text-bad"}`}>{man(r.area)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs leading-5 text-dim">
            권장 문턱: 예약 {card.recommendX}팀 이상 (메뉴만 주문 기준 손익분기). 상권 평균 {won(card.areaTicket)}은 광화문역 상권 21~24시 추정매출을 결제 건수로 나눈 값이고, 홈과 사업 모델 화면의 「2팀 {man(card.areaNet2)}」이 이 기준입니다. 비용은 근무자 1명 야간 가산 {won(card.labor)}, 공과금 {won(card.utility)}, 식재료 {Math.round(card.costRate * 100)}%, 수수료 {Math.round(card.feeRate * 100)}%로 계산했어요(가정 포함). 예약 없이 오는 현장 손님 매출은 넣지 않았어요.
          </p>
          {shop.pledge && shop.pledge.x < card.recommendX && (
            <p className="mt-3 rounded-lg bg-bad/10 px-3 py-2 text-xs leading-5 text-bad">
              지금 약정한 문턱({shop.pledge.x}팀)은 손익분기({card.recommendX}팀)보다 낮아요. 이 메뉴 가격이면 {shop.pledge.x}팀일 때 {man(card.rows[Math.min(shop.pledge.x, 4)].net)}입니다. 문턱을 {card.recommendX}팀으로 올리거나 메뉴 가격을 살펴보세요.
            </p>
          )}
        </Card>

        <Card className="order-3">
          <h2 className="text-sm font-bold">손익 계산기 · 내 가게 숫자로<Help k="손익분기" /></h2>
          <p className="mt-1 text-xs text-dim">막대를 움직여 몇 팀이 모이면 열 만한지 확인하세요.</p>
          <ProfitCalc base={card} seats={shop.seats} current={data.count} onUse={(v) => { setX(v); setOk(`예약 조건을 ${v}팀으로 맞췄어요. 아래에서 약정을 눌러 등록하세요.`); }} />
        </Card>

        <Card className="order-3">
          <h2 className="text-sm font-bold">약정 보드<Help k="약정" /></h2>
          <p className="mt-1 text-xs text-dim">내 조건은 다른 점주와 관객에게 공개되지 않아요.</p>
          <fieldset disabled={!open} className="mt-4 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">나 포함 <b className="text-glow2">{n}곳</b> 이상이 열고</span>
              <Stepper value={n} set={setN} min={1} max={data.shopCount} label="가게 수" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">내 가게 예약이 <b className="text-glow2">{x}팀</b> 이상이면 연다<Help k="문턱" /><Help k="팀" /></span>
              <Stepper value={x} set={setX} min={1} max={shop.seats} label="예약 건수" />
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              앙코르 메뉴 (이 공연 한정)
              <input value={menu} onChange={(e) => setMenu(e.target.value)} maxLength={30} className="min-h-11 rounded-xl border border-line bg-night px-3 text-base" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              메뉴 가격 (원)
              <input value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="min-h-11 rounded-xl border border-line bg-night px-3 text-base tabular-nums" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              티켓 인증 손님 서비스 (선택)
              <select value={perk} onChange={(e) => setPerk(e.target.value)} className="min-h-11 rounded-xl border border-line bg-night px-3 text-base">
                <option value="">혜택 없음</option>
                {PERKS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <span className="text-xs leading-5 text-dim">오늘 공연·전시 티켓을 보여 준 손님에게 드리는 덤입니다. 식대를 깎는 할인이 아니라 사장님이 고르는 서비스라서, 위 손익 계산에는 넣지 않았어요(원가는 가게마다 다릅니다).</span>
            </label>
            {open && (
              <>
            <Btn disabled={busy || !changed} onClick={() => run({ type: "pledge", shopId, n, x, menu, menuPrice: Number(price) || 0, perk }, shop.pledge ? "조건을 바꿨어요." : "약정했어요. 이제 관객이 예약할 수 있어요.")}>
                  {shop.pledge ? "조건 바꾸기" : "이 조건으로 약정하기"}
                </Btn>
                {shop.pledge && (
                  <Btn kind="danger" disabled={busy} onClick={() => { if (window.confirm("약정을 거두면 이 가게의 예약이 모두 취소돼요. 거둘까요?")) run({ type: "unpledge", shopId }, "약정을 거뒀어요."); }}>
                    약정 거두기
                  </Btn>
                )}
              </>
            )}
          </fieldset>
          {!open && <p className="mt-3 text-xs text-dim">마감 뒤에는 조건을 바꿀 수 없어요.</p>}
        </Card>

        {!open && !data.inBundle && (
          <Card className="order-2">
            <h2 className="text-sm font-bold">포장 픽업으로 열기</h2>
            <p className="mt-1 text-sm text-dim">연장영업이 성사되지 않았어도 포장 픽업만 열 수 있어요. 관객 화면에 표시돼요.</p>
            <Btn kind={shop.pickup ? "ghost" : "main"} className="mt-3 w-full" disabled={busy} onClick={() => run({ type: "pickup", shopId, on: !shop.pickup })}>
              {shop.pickup ? "포장 픽업 닫기" : "포장 픽업으로 열기"}
            </Btn>
          </Card>
        )}

        <Card className={open ? "order-last" : "order-2"}>
          <h2 className="text-sm font-bold">예약 {data.reservations.length}팀</h2>
          {data.reservations.length === 0 && <p className="mt-2 text-sm text-dim">아직 예약이 없어요.</p>}
          {data.lateCancel > 0 && (data.belowPledge ? (
            <p role="alert" className="mt-2 rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-sm leading-6 text-bad">
              <b>확정 뒤 취소 {data.lateCancel}건</b> · {data.countAtConfirm != null && <>확정 때 {data.countAtConfirm}팀이던 예약이 </>}지금 {data.count}팀으로, 약정한 문턱({shop.pledge?.x}팀) 아래입니다. 지금 팀 수로는 메뉴만 주문 기준 {man(data.netNow)}입니다. 영업 확정은 그대로이고, 빈자리는 공연이 끝날 때까지 다시 예약을 받습니다.
            </p>
          ) : (
            <p className="mt-2 rounded-lg bg-panel2 px-3 py-2 text-sm text-dim">확정 뒤 취소 <b className="text-ink">{data.lateCancel}건</b> · 공연 시작 전에 알려 와서 자리는 다시 예약을 받습니다. 지금 {data.count}팀으로 약정한 문턱은 넘습니다.</p>
          ))}
          <ul className="mt-2 flex flex-col divide-y divide-line">
            {data.reservations.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold"><span className="mr-1.5 rounded bg-panel2 px-1.5 py-0.5 text-xs font-medium tabular-nums text-dim">{r.no}</span>{r.nick} · {r.party}명{r.ticket && shop.perk ? <span className="ml-1.5 rounded bg-glow/20 px-1.5 py-0.5 text-xs font-bold text-glow2">티켓 인증 · {shop.perk}</span> : null}</span>
                  <span className="flex gap-1">
                    {r.status === "held" && <Tag>확정 전</Tag>}
                    {r.status === "needs_move" && <Tag tone="bad">변경 안내 중</Tag>}
                    {r.status === "confirmed" && !r.checkedIn && !r.noShow && <Tag tone="glow">{r.deposit > 0 ? `예약금 ${won(r.deposit)}` : "확정 · 방문 전"}</Tag>}
                    {r.checkedIn && !r.paid && <Tag tone="ok">입장</Tag>}
                    {r.paid && <Tag tone="ok">결제 {won(r.bill ?? 0)}</Tag>}
                    {r.noShow && <Tag tone="bad">{r.deposit > 0 ? "미방문 · 예약금 지급" : "미방문 · 노쇼 기록"}</Tag>}
                  </span>
                </div>
                {r.status === "confirmed" && !r.paid && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {!r.checkedIn && !r.noShow && !data.closed && <Btn kind="ghost" disabled={busy} onClick={() => run({ type: "checkin", shopId, resId: r.id })}>입장 확인</Btn>}
                    {!r.noShow && !(data.closed && !r.checkedIn) && (
                      <>
                        <input
                          aria-label={`${r.nick} 식대`}
                          value={bills[r.id] ?? String(r.bill ?? card.ticket)}
                          onChange={(e) => setBills({ ...bills, [r.id]: e.target.value.replace(/\D/g, "") })}
                          inputMode="numeric"
                          className="min-h-11 w-28 rounded-xl border border-line bg-night px-3 text-right text-base tabular-nums"
                        />
                        <Btn disabled={busy || !r.checkedIn} onClick={() => run({ type: "bill", shopId, resId: r.id, amount: Number(bills[r.id] ?? r.bill ?? card.ticket) }, "식대를 청구했어요. 관객 화면에 결제 버튼이 떠요.")}>
                          {r.bill == null ? "식대 청구" : "다시 청구"}
                        </Btn>
                      </>
                    )}
                    {!r.checkedIn && !data.closed && <Btn kind="ghost" disabled={busy} onClick={() => run({ type: "noshow", shopId, resId: r.id })}>{r.noShow ? "미방문 취소" : "미방문"}</Btn>}
                    {!r.checkedIn && !r.noShow && !data.closed && <p className="w-full text-xs text-dim">식대 청구는 입장을 확인한 뒤에 할 수 있어요. 손님은 예약할 때 카드를 등록하지 않고, 청구를 받으면 손님 화면에서 결제합니다.</p>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>

        {data.phase === "confirmed" && data.inBundle && (
          <div className="order-2 flex flex-col gap-4">
            <Card>
              <h2 className="text-sm font-bold">오늘 밤 정산 (모의)</h2>
              <div className="mt-2 text-sm">
                <Line k="앱 결제 식대" v={won(data.settle.paidTotal)} />
                <Line k={`수수료 ${Math.round(card.feeRate * 100)}%`} v={`- ${won(data.settle.fee)}`} />
                {data.settle.noShowTotal > 0 && <Line k="미방문 예약금" v={won(data.settle.noShowTotal)} />}
                <Line k="받을 금액" v={won(data.settle.payout)} strong />
              </div>
              <p className="mt-2 text-xs leading-5 text-dim">손님이 식사 뒤 앱에서 낸 식대만 셉니다. 손님이 가게 카드기나 현금으로 낸 식대에는 수수료가 없습니다.</p>
            </Card>
            {!data.closed && <Card className="flex flex-col items-center gap-2">
              <h2 className="self-start text-sm font-bold">현장 QR · 남은 자리 예약</h2>
              {origin && <Qr text={origin + withAlley(`/audience?shop=${shopId}`)} size={150} />}
              <p className="text-center text-xs text-dim">가게 앞에 붙여 두면 예약하지 않은 관객이 남은 자리를 예약해요.</p>
            </Card>}
          </div>
        )}

        <Btn kind="ghost" className="order-last" onClick={leave}>다른 가게로 보기</Btn>
      </div>
    </Shell>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl bg-night/60 px-2 py-2">
      <div className="text-base font-extrabold tabular-nums">{v}</div>
      <div className="text-xs text-dim">{k}</div>
    </div>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`mt-1 flex justify-between ${strong ? "border-t border-line pt-2 text-base font-bold" : "text-dim"}`}>
      <span>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}
