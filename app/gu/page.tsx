"use client";
import Link from "next/link";
import { Help } from "@/components/term";
import { CARD } from "@/lib/engine";
import { useEffect, useState } from "react";
import { Alley, Card, Loading, Shell, Tag } from "@/components/ui";
import { currentAlley, useLive, won } from "@/lib/client";
import type { AdminView, GuView } from "@/lib/views";
import { Tonight } from "@/components/tonight";
import { CloseVsCrowd, MonthlyTrend } from "@/components/guchart";

const pct = (v: number) => Math.round(v * 100) + "%";

export default function GuPage() {
  const { data, error } = useLive<AdminView>("role=admin");
  const { data: all } = useLive<GuView>("role=gu");
  const [picked, setPicked] = useState("gwanghwamun");
  useEffect(() => {
    setPicked(currentAlley() ?? "gwanghwamun");
  }, []);
  if (!data) return <Shell title="자치구 대시보드"><Loading error={error} /></Shell>;
  const s = data.stats;
  const tiles = [
    { k: "골목 야간 영업률", v: pct(s.nightOpenRate), d: `확정 ${s.lit}곳 ÷ 골목 ${s.shopCount}곳`, goal: null },
    { k: "연장 참여 전환율", v: pct(s.joinRate), d: `약정 ${s.pledged}곳 ÷ 안내 ${s.shopCount}곳`, goal: "목표 40% 이상" },
    { k: "점포 확정률", v: pct(s.confirmRate), d: `확정 ${s.lit}곳 ÷ 약정 ${s.pledged}곳`, goal: "목표 60% 이상" },
    { k: "이행률", v: !s.confirmedCount ? "–" : s.closed || s.checkedIn + s.noShow >= s.confirmedCount ? pct(s.checkedIn / s.confirmedCount) : "진행 중", d: s.confirmedCount && !(s.closed || s.checkedIn + s.noShow >= s.confirmedCount) ? `입장 ${s.checkedIn}팀 · 아직 ${s.confirmedCount - s.checkedIn - s.noShow}팀 남음 (영업 종료 뒤 확정)` : `입장 ${s.checkedIn}팀 ÷ 확정 예약 ${s.confirmedCount}팀`, goal: "목표 90% 이상" },
    { k: "예약", v: `${s.reservations}건`, d: `${s.people}명`, goal: "회당 24건 목표" },
    { k: "예약 손님 식대", v: won(s.paidTotal), d: `앱 결제 ${s.paidCount}건 (모의)`, goal: "회당 180만 원 이상" },
  ];
  return (
    <Shell title="자치구 대시보드" sub={all ? `골목 ${all.total.alleys}곳 · 오늘 밤 불이 켜진 골목 ${all.total.onAlleys}곳` : "골목별 야간 영업 현황"}>
      <div className="flex flex-col gap-4">
        {all && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { k: "전체 야간 영업률", v: all.total.shopCount ? pct(all.total.lit / all.total.shopCount) : "–", d: `확정 ${all.total.lit}곳 ÷ 점포 ${all.total.shopCount}곳` },
                { k: "연장 참여 전환율", v: all.total.shopCount ? pct(all.total.pledged / all.total.shopCount) : "–", d: `약정 ${all.total.pledged}곳 ÷ 안내 ${all.total.shopCount}곳` },
                { k: "예약", v: `${all.total.reservations}건`, d: `${all.total.people}명 · 골목 ${all.total.alleys}곳 합계` },
                { k: "예약 손님 식대", v: won(all.total.paidTotal), d: `앱 결제 ${all.total.paidCount}건 (모의)` },
              ].map((t) => (
                <Card key={t.k}>
                  <p className="text-xs text-dim">{t.k}<Help k={t.k} /></p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums">{t.v}</p>
                  <p className="mt-1 text-xs text-dim">{t.d}</p>
                </Card>
              ))}
            </div>
            <Tonight rows={all.rows} />
            <MonthlyTrend />
            <CloseVsCrowd />
            <Card>
              <h2 className="text-sm font-bold">골목별 비교</h2>
              <p className="mt-0.5 text-xs text-dim">골목을 누르면 아래에 그 골목의 상세가 나옵니다.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="text-xs text-dim">
                    <tr className="border-b border-line">
                      <th className="py-2 pr-3 font-medium">골목</th>
                      <th className="py-2 pr-3 text-center font-medium">상태</th>
                      <th className="py-2 pr-3 text-center font-medium">약정</th>
                      <th className="py-2 pr-3 text-center font-medium">확정 점포</th>
                      <th className="py-2 pr-3 text-center font-medium">영업률</th>
                      <th className="py-2 text-center font-medium">예약</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {all.rows.map((r) => (
                      <tr key={r.id} className={`border-b border-line/60 last:border-0 ${picked === r.id ? "bg-glow/10" : ""}`}>
                        <td className="py-2 pr-3">
                          <Link href={`/gu?alley=${r.id}`} onClick={() => setPicked(r.id)} className="font-bold underline decoration-line underline-offset-2 hover:decoration-dim">{r.name}</Link>
                          <span className="ml-1.5 text-xs text-dim">{r.district}</span>
                        </td>
                        <td className="py-2 pr-3 text-center">
                          <Tag tone={r.phase === "confirmed" ? "glow" : r.phase === "failed" ? "bad" : "dim"}>
                            {r.phase === "confirmed" ? "확정" : r.phase === "failed" ? "무산" : r.need > 0 ? `확정까지 ${r.need}팀` : "조건 충족"}
                          </Tag>
                        </td>
                        <td className="py-2 pr-3 text-center">{r.pledged}/{r.shopCount}곳</td>
                        <td className="py-2 pr-3 text-center">{r.lit}곳</td>
                        <td className="py-2 pr-3 text-center">{r.shopCount ? pct(r.lit / r.shopCount) : "–"}</td>
                        <td className="py-2 text-center">{r.reservations}건 · {r.people}명</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <h2 className="mt-2 text-base font-extrabold">{data.event.alley} 상세 <span className="ml-1 text-xs font-normal text-dim">{data.event.venue} · {data.event.title}</span></h2>
          </>
        )}
        <Card glow={data.phase === "confirmed"}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold">{data.event.alley}</h2>
            <Tag tone={s.closed ? "dim" : data.phase === "confirmed" ? "glow" : data.phase === "failed" ? "bad" : "dim"}>
              {data.phase === "open" ? "예약·약정 받는 중" : s.closed ? "영업 종료" : data.phase === "confirmed" ? "연장영업 확정" : "무산"}
            </Tag>
          </div>
          <Alley shops={data.shops} />
          {data.phase === "confirmed" && (
            <div className="mt-4 rounded-xl border border-glow/50 bg-glow/10 p-4">
              <p className="text-xs font-bold text-glow2">이 공연 한 번의 골목 효과</p>
              <p className="mt-1 text-lg font-extrabold leading-7">
                오늘 밤 {s.lit}곳 점등 · 확정 예약 {s.confirmedCount}건{s.noShow > 0 ? ` (미방문 ${s.noShow}건)` : ""} · 예상 추가 매출 {won(s.expected)}
              </p>
              <p className="mt-1 text-xs leading-5 text-dim">
                예상 추가 매출 = {s.noShow > 0 ? `확정 예약 ${s.confirmedCount}건에서 미방문 ${s.noShow}건을 뺀 ${s.confirmedCount - s.noShow}팀` : `확정 예약 ${s.confirmedCount}팀`} × 가게별 앙코르 메뉴 가격(식대가 청구된 예약은 그 금액). 한 팀이 메뉴 하나만 주문한다고 본 가장 적은 값이고, 체험 화면과 같은 값입니다. 메뉴 가격은 시연용 가정입니다. 추가 주문까지 포함된 상권 평균 건당 결제액 {won(CARD.ticket)}(광화문역 상권 21~24시, 서울 열린데이터광장 추정매출)으로 보면 {won(s.expectedArea)}입니다. 예약 없이 오는 현장 손님은 넣지 않았습니다.{s.lateCancel > 0 && ` 확정 뒤 취소 ${s.lateCancel}건은 뺐습니다.`}
              </p>
            </div>
          )}
        </Card>
        <div className="grid grid-cols-2 gap-3">
          {tiles.map((t) => (
            <Card key={t.k}>
              <p className="text-xs text-dim">{t.k}<Help k={t.k} /></p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{t.v}</p>
              <p className="mt-1 text-xs text-dim">{t.d}</p>
              {t.goal && <p className="mt-1 text-xs text-glow2">{t.goal}</p>}
            </Card>
          ))}
        </div>
        <Card>
          <h2 className="text-sm font-bold">가게별 현황 · {data.shops.length}곳</h2>
          <ul className="mt-2 max-h-[26rem] divide-y divide-line overflow-y-auto pr-1 text-sm">
            {data.shops.map((v) => (
              <li key={v.id} className="flex items-center justify-between py-2">
                <span>{v.name} <span className="text-xs text-dim">{v.cat}{v.closes && ` · 평소 ${v.closes}까지`}</span></span>
                <span className="flex items-center gap-2 tabular-nums text-dim">
                  예약 {v.count}팀
                  {v.lit ? <Tag tone="glow">영업</Tag> : v.pledged ? <Tag>약정</Tag> : <Tag>미참여</Tag>}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <p className="text-center text-xs leading-5 text-dim">
          목표치는 시범 운영 계획의 성과 지표입니다. 점주별 조건은 자치구에도 공개하지 않고 집계만 보여 줍니다. 모든 골목의 일정과 약정·예약은 시연용 가정이고, 가게는 실제 가게(제휴 전)입니다.
        </p>
      </div>
    </Shell>
  );
}
