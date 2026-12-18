"use client";
import { useEffect, useState } from "react";
import { useLive, withAlley, won } from "@/lib/client";
import type { GuView } from "@/lib/views";

const PLATFORM = 0.05;
const PG = 0.03;

/** 운영사 수입(모의): 앱으로 결제된 예약 식대에서 플랫폼 5%·결제 3%가 쌓이는 것을 골목별로 보여 준다 */
export function PlatformRevenue({ live = false, className = "" }: { live?: boolean; className?: string }) {
  const polled = useLive<GuView>(live ? "role=gu" : null);
  const [once, setOnce] = useState<GuView | null>(null);
  useEffect(() => {
    if (live) return;
    fetch(withAlley("/api/state?role=gu")).then((r) => r.json()).then(setOnce).catch(() => {});
  }, [live]);
  const d = live ? polled.data : once;
  const rows = d ? d.rows.filter((r) => r.paidTotal > 0) : [];
  const total = d?.total.paidTotal ?? 0;
  return (
    <section className={`rounded-2xl border border-line/80 bg-panel p-5 shadow-[0_1px_2px_rgba(21,27,48,0.05)] ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold">운영사 수입 <span className="font-normal text-dim">· 모의 결제 기준{live ? " · 실시간" : ""}</span></h2>
        <span className="text-xs text-dim">{d ? `${d.total.alleys}개 골목 합계` : ""}</span>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line/80 bg-line/80 text-center">
        <div className="bg-panel2/70 p-3">
          <dt className="text-[0.6875rem] text-dim">결제된 예약 식대</dt>
          <dd className="mt-1 text-lg font-extrabold tabular-nums">{d ? won(total) : "–"}</dd>
          <dd className="text-[0.6875rem] text-dim">{d ? `${d.total.paidCount}건` : ""}</dd>
        </div>
        <div className="bg-[#fff6e0] p-3">
          <dt className="text-[0.6875rem] text-glow2">플랫폼 수수료 5%</dt>
          <dd className="mt-1 text-lg font-extrabold tabular-nums text-glow2">{d ? won(Math.round(total * PLATFORM)) : "–"}</dd>
          <dd className="text-[0.6875rem] text-dim">우리 수입</dd>
        </div>
        <div className="bg-panel2/70 p-3">
          <dt className="text-[0.6875rem] text-dim">결제 수수료 3%</dt>
          <dd className="mt-1 text-lg font-extrabold tabular-nums">{d ? won(Math.round(total * PG)) : "–"}</dd>
          <dd className="text-[0.6875rem] text-dim">결제대행사 몫</dd>
        </div>
      </dl>
      {d && rows.length === 0 && <p className="mt-3 text-xs leading-5 text-dim">아직 결제된 식대가 없습니다. 골목이 확정된 뒤 사장님 화면에서 식대를 청구하고 관객이 결제하면 여기에 쌓입니다.</p>}
      {rows.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5 text-xs">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate"><b>{r.name}</b> <span className="text-dim">{r.district} · 결제 {r.paidCount}건 {won(r.paidTotal)}</span></span>
              <span className="shrink-0 font-bold tabular-nums text-glow2">+{won(Math.round(r.paidTotal * PLATFORM))}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[0.6875rem] leading-5 text-dim">요율은 가정입니다. 골목이 확정되지 않은 밤에는 점주도 운영사도 받는 돈이 없습니다.</p>
    </section>
  );
}
