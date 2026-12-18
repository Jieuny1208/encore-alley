"use client";
import { useState } from "react";
import { Btn } from "@/components/ui";
import { man, won } from "@/lib/client";

type Base = { ticket: number; costRate: number; feeRate: number; labor: number; utility: number };

/** 손익 계산기: 사장님이 자기 가게 숫자를 넣어 손익분기 예약 건수를 직접 본다. 계산식은 손익 카드와 같다. */
export function ProfitCalc({ base, seats, current, onUse }: { base: Base; seats: number; current: number; onUse: (x: number) => void }) {
  const [ticket, setTicket] = useState(base.ticket);
  const [staff, setStaff] = useState(1);
  const [cost, setCost] = useState(Math.round(base.costRate * 100));
  const [teams, setTeams] = useState(Math.max(1, Math.min(current, 8)));

  const perTeam = ticket * (1 - cost / 100 - base.feeRate);
  const fixed = base.labor * staff + base.utility;
  const net = Math.round(teams * perTeam - fixed);
  const even = perTeam > 0 ? Math.max(1, Math.ceil(fixed / perTeam)) : null;
  const usable = even !== null && even <= seats;

  const rows = [
    { k: "예약 한 건의 결제액", v: won(ticket), min: 20000, max: 200000, step: 2000, val: ticket, set: setTicket },
    { k: "연장 시간 근무자", v: `${staff}명 · ${won(base.labor * staff)}`, min: 1, max: 4, step: 1, val: staff, set: setStaff },
    { k: "식재료 원가율", v: `${cost}%`, min: 20, max: 60, step: 1, val: cost, set: setCost },
    { k: "들어온 예약", v: `${teams}건`, min: 0, max: 12, step: 1, val: teams, set: setTeams },
  ];
  return (
    <div>
      <div className="mt-3 flex flex-col gap-3">
        {rows.map((r) => (
          <label key={r.k} className="block text-xs">
            <span className="flex items-baseline justify-between">
              <span className="text-dim">{r.k}</span>
              <span className="text-sm font-bold tabular-nums">{r.v}</span>
            </span>
            <input type="range" min={r.min} max={r.max} step={r.step} value={r.val} onChange={(e) => r.set(Number(e.target.value))} className="mt-1 w-full accent-[#f7a51c]" style={{ colorScheme: "light" }} />
          </label>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-panel2 p-3">
          <p className="text-[0.6875rem] text-dim">2시간 실수령</p>
          <p className={`mt-0.5 text-xl font-extrabold tabular-nums ${net >= 0 ? "text-ok" : "text-bad"}`}>{man(net)}</p>
          <p className="mt-0.5 text-[0.6875rem] text-dim">매출 {won(teams * ticket)}</p>
        </div>
        <div className="rounded-xl bg-panel2 p-3">
          <p className="text-[0.6875rem] text-dim">손익분기</p>
          <p className="mt-0.5 text-xl font-extrabold tabular-nums">{even === null ? "–" : `예약 ${even}건`}</p>
          <p className="mt-0.5 text-[0.6875rem] text-dim">{even === null ? "이 조건에서는 남지 않아요" : "이만큼 모이면 손해가 없어요"}</p>
        </div>
      </div>
      {usable && (
        <Btn className="mt-3 w-full" onClick={() => onUse(even)}>
          내 조건을 예약 {even}건 이상으로 맞추기
        </Btn>
      )}
      {even !== null && !usable && <p className="mt-3 text-xs text-bad">손익분기가 내 가게 좌석({seats}팀)보다 많아요. 근무자 수나 결제액을 다시 살펴보세요.</p>}
      <p className="mt-3 text-[0.6875rem] leading-5 text-dim">
        수수료 {Math.round(base.feeRate * 100)}%, 공과금 {won(base.utility)}, 근무자 1명 {won(base.labor)}(2시간, 야간 가산)은 가정값입니다. 버튼을 누르면 아래 약정 조건의 예약 건수만 바뀌고, 약정은 직접 눌러야 등록됩니다.
      </p>
    </div>
  );
}
