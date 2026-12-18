"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HaechiGuide } from "@/components/haechi";
import { Icon } from "@/components/icons";
import { Btn, Card, Loading, Notice, Shell, Stepper, Tag } from "@/components/ui";
import { act, currentRoom, meters, newId, useLive, useStored, won } from "@/lib/client";
import type { MyView } from "@/lib/views";

type Item = MyView["list"][number];

/** 예약 한 건이 지금 어떤 상태인지: 꼬리표와 한 줄 설명 */
function stateOf(r: Item): { tag: string; tone: "glow" | "ok" | "bad" | "dim"; line: string } {
  if (r.status === "cancelled") return { tag: "취소됨 · 낸 돈 0원", tone: "bad", line: "골목 조건이 맞지 않아 예약이 자동으로 취소됐어요. 낸 돈은 없습니다." };
  if (r.status === "needs_move") return { tag: "가게 변경 필요", tone: "bad", line: "이 가게는 이번에 열지 않아요. 문을 여는 가게로 옮길 수 있어요." };
  if (r.status === "held")
    return r.need > 0
      ? { tag: "예약 완료 · 확정 기다리는 중", tone: "glow", line: `골목이 켜지려면 ${r.need}팀이 더 필요해요. 안 모이면 자동으로 취소되고 낼 돈은 없습니다.` }
      : { tag: "예약 완료 · 조건 맞음", tone: "glow", line: `조건이 맞았어요. 마감(${r.event.deadline}) 때 가게 ${r.litCount}곳과 함께 확정됩니다.` };
  if (r.paid) return { tag: "식대 정산 완료", tone: "ok", line: `식대 ${won(r.due ?? 0)}을 결제했어요. 다녀와 주셔서 고맙습니다.` };
  if (r.bill != null) return { tag: "식대 결제 필요", tone: "glow", line: `식대 ${won(r.due ?? 0)}이 청구됐어요. 예약 화면에서 결제해 주세요.` };
  if (r.checkedIn) return { tag: "입장 완료", tone: "ok", line: "가게에 도착했어요. 식사 뒤에 이 예약에서 식대를 결제합니다." };
  return { tag: "예약 확정 · 방문 전", tone: "ok", line: r.canCancel ? "가게가 이 예약을 믿고 문을 엽니다. 못 오게 되면 공연 시작 전까지 취소해 주세요." : "공연이 시작돼 취소는 닫혔어요. 예약 화면의 QR을 가게에서 보여 주세요." };
}

export default function MyPage() {
  const [cid, , ready] = useStored("encore.cid", newId);
  const { data, error, reload } = useLive<MyView>(ready && cid ? `role=my&cid=${cid}` : null);
  const [room, setRoom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null); // 확정 예약 취소는 한 번 더 묻는다
  useEffect(() => setRoom(currentRoom()), []);

  const title = "내 예약";
  if (!data || !cid) return <Shell title={title}><Loading error={error} /></Shell>;

  const live = data.list.filter((r) => r.status !== "cancelled");
  const gone = data.list.filter((r) => r.status === "cancelled");
  const open = (r: Item) => `/audience?alley=${r.alley}${room ? `&room=${room}` : ""}#my-reservation`;
  const send = async (r: Item, a: Parameters<typeof act>[0]) => {
    if (busy) return;
    setBusy(true);
    setMsg(await act(a, r.alley));
    await reload();
    setBusy(false);
  };
  // 가게에 도착하기 전(확정 전·확정 뒤 모두)에는 인원을 바꿀 수 있다
  const canResize = (r: Item) => (r.status === "held" || r.status === "confirmed") && !r.checkedIn && r.bill == null;

  return (
    <Shell title={title} sub="이 휴대폰(브라우저)으로 한 예약을 골목과 상관없이 한곳에 모았어요. 가입이나 로그인은 없습니다.">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <Notice text={msg} />

        {live.length > 0 && (
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              { k: "예약", v: `${live.length}건` },
              { k: "확정", v: `${live.filter((r) => r.status === "confirmed").length}건` },
              { k: "예약할 때 낸 돈", v: won(live.reduce((t, r) => t + r.deposit, 0)) },
            ].map((x) => (
              <div key={x.k} className="rounded-2xl border border-line/80 bg-panel px-2 py-3">
                <dd className="text-xl font-extrabold tabular-nums">{x.v}</dd>
                <dt className="mt-0.5 text-xs text-dim">{x.k}</dt>
              </div>
            ))}
          </dl>
        )}

        {live.length === 0 && (
          <HaechiGuide pose="sit" height={120} title={<h2 className="text-lg font-extrabold">아직 예약이 없어요</h2>}>
            <p className="mt-1 text-sm leading-6 text-dim">공연 뒤에 갈 가게를 고르면 여기에 모입니다. 예약할 때 내는 돈은 0원이고, 골목이 안 열리면 자동으로 취소돼요.</p>
            <Link href="/audience" className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-glow px-5 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">
              오늘 밤 갈 가게 고르기 <Icon name="arrow" />
            </Link>
          </HaechiGuide>
        )}

        <ul className="flex flex-col gap-3">
          {[...live, ...gone].map((r) => {
            const st = stateOf(r);
            return (
              <li key={`${r.alley}-${r.id}`}>{/* 예약 id는 골목마다 따로 매겨진다 */}
                <Card glow={r.status === "confirmed" && !r.paid} className={r.status === "cancelled" ? "opacity-70" : ""}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag tone={st.tone}>{st.tag}</Tag>
                    {r.lit > 0 && r.status !== "cancelled" && <Tag tone="glow"><Icon name="bulb" /> 내 예약으로 가게 {r.lit}곳 점등</Tag>}
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold">{r.shopName} <span className="font-bold text-dim">· {r.party}명</span></h2>
                  <p className="text-sm text-dim">{r.menu}</p>
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-dim">골목</dt>
                    <dd className="font-medium">{r.district} {r.alleyName}</dd>
                    <dt className="text-dim">공연</dt>
                    <dd className="font-medium">{r.event.venue} · {r.event.title}</dd>
                    {r.walk != null && <><dt className="text-dim">가는 길</dt><dd className="font-medium">공연장에서 도보 {r.walk}분 <span className="font-normal text-dim">· {meters(r.walkM)}</span></dd></>}
                    <dt className="text-dim">여는 시간</dt>
                    <dd className="font-medium tabular-nums">{r.event.openHours}</dd>
                    <dt className="text-dim">예약번호</dt>
                    <dd className="font-bold tabular-nums">{r.no}</dd>
                  </dl>
                  <p className="mt-3 rounded-xl bg-panel2 px-3 py-2 text-sm leading-6">{st.line}</p>
                  {canResize(r) && (
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
                      <span className="text-sm font-bold">인원 바꾸기<span className="ml-1.5 text-xs font-normal text-dim">도착 전까지</span></span>
                      <Stepper value={r.party} set={(n) => send(r, { type: "party", cid, resId: r.id, party: n })} min={1} max={8} label={`${r.shopName} 인원`} />
                    </div>
                  )}
                  {r.status !== "cancelled" && (
                    <div className={`mt-3 grid gap-2 ${r.canCancel ? "grid-cols-2" : ""}`}>
                      <Link href={open(r)} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-glow px-4 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">
                        {r.status === "needs_move" ? "다른 가게로 옮기기" : r.status === "held" ? "일행에게 공유하기" : r.bill != null && !r.paid ? "식대 결제하러 가기" : r.paid ? "정산 내역 보기" : "입장 QR 보기"}
                      </Link>
                      {r.canCancel && (ask === `${r.alley}-${r.id}` ? (
                        <Btn kind="danger" disabled={busy} onClick={async () => { await send(r, { type: "cancel", cid, resId: r.id }); setAsk(null); }}>정말 취소하기</Btn>
                      ) : (
                        <Btn kind="ghost" disabled={busy} onClick={() => (r.status === "held" ? send(r, { type: "cancel", cid, resId: r.id }) : setAsk(`${r.alley}-${r.id}`))}>{r.status === "held" ? "예약 취소" : "못 가요 · 취소"}</Btn>
                      ))}
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>

        {live.length > 0 && (
          <Link href="/audience" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-panel2 px-5 text-sm font-medium text-ink hover:border-dim/60">
            다른 골목에서도 예약하기 <Icon name="arrow" />
          </Link>
        )}
        <p className="text-center text-xs leading-5 text-dim">가게는 실제 가게(제휴 전)이고 일정·약정·메뉴는 시연용입니다. 예약은 가게에 전달되지 않으며, 결제는 실제 돈이 오가지 않는 모의입니다.</p>
      </div>
    </Shell>
  );
}
