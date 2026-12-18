"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icons";
import { Alley, Gauge, Qr, Sheet } from "./ui";
import { useLive, withAlley } from "@/lib/client";
import type { AudienceView } from "@/lib/views";

/**
 * 티켓 예매사에 넣을 위젯의 예시 화면. 예매 완료 화면 아래에 골목 점등 게이지가 붙고,
 * 예약한 관객은 가게에서 입장 QR 을 보여 준다. 제휴 전이라 예매사 이름은 쓰지 않는다.
 */
export function TicketMockButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { data } = useLive<AudienceView>(open ? "cid=ticket-preview" : null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-panel px-3.5 text-sm font-bold text-ink hover:border-glow ${className}`}>
        <Icon name="ticket" /> 예매 완료 화면 위젯 · 입장 QR 미리보기
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="예매 완료 화면에 붙는 위젯 (예시)">
        <p className="mb-3 rounded-lg bg-panel2 px-3 py-2 text-xs leading-5 text-dim">제휴 전 예시 화면입니다. 실제 예매사와 계약된 것은 아니며, 아래 게이지는 지금 이 골목의 실제 상태를 보여 줍니다.</p>
        <div className="overflow-hidden rounded-2xl border border-line">
          <div className="bg-panel2 px-4 py-3">
            <p className="text-[0.6875rem] font-bold text-dim">티켓 예매처 화면 (예시)</p>
            <p className="mt-1 text-base font-extrabold">예매가 완료되었습니다</p>
            <p className="mt-1 text-xs leading-5 text-dim">{data ? `${data.event.venue} · ${data.event.title} · ${data.event.endsAt} 종료` : "공연 정보를 불러오는 중…"} · 2매</p>
          </div>
          <div className="border-t border-dashed border-line p-4">
            <p className="text-xs font-bold text-glow2">공연 끝나고 갈 곳 · 앙코르 골목</p>
            {data ? (
              <>
                <div className="mt-2"><Gauge need={data.gauge.need} have={data.gauge.have} total={data.gauge.total} phase={data.phase} litCount={data.gauge.litCount} /></div>
                <div className="mt-3"><Alley shops={data.shops} pending={data.phase === "open" && data.gauge.need === 0} /></div>
                <p className="mt-3 text-xs leading-5 text-dim">{data.event.alley} 가게들이 {data.event.openHours} 문을 열지, 예약이 모이는 만큼 정해집니다. 골목이 안 열리면 예약금은 결제되지 않습니다.</p>
                <Link href={withAlley("/audience")} className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-glow px-4 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">공연 뒤 갈 가게 예약하기</Link>
              </>
            ) : <p className="mt-2 text-xs text-dim">골목 상태를 불러오는 중…</p>}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4 rounded-2xl border border-line p-4">
          <Qr text="ENCORE-SAMPLE-A-012" size={104} />
          <div className="text-xs leading-5 text-dim">
            <p className="text-sm font-bold text-ink">입장 QR (예시)</p>
            <p>예약번호 <b className="tabular-nums text-ink">A-012</b> · 2명</p>
            <p className="mt-1">골목이 확정되면 관객 화면의 내 예약 카드에 나옵니다. 가게에서 보여 주면 점주가 같은 번호로 입장을 확인하고, 식대에서 예약금이 빠집니다.</p>
          </div>
        </div>
      </Sheet>
    </>
  );
}
