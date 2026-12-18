"use client";
import { useEffect, useId, useRef, useState } from "react";

/** 서비스에서 쓰는 낯선 말 풀이 */
export const GLOSS: Record<string, string> = {
  약정: "사장님이 미리 정해 두는 조건부 약속입니다. \"예약이 이만큼 모이면 연장해서 연다\"고 걸어 두는 것이고, 조건이 안 맞으면 열지 않아도 됩니다.",
  문턱: "가게가 문을 열기로 한 최소 조건입니다. 예: 내 가게 예약 2건 이상, 함께 여는 가게 3곳 이상.",
  점등: "조건이 맞아 가게의 연장영업이 확정된 상태입니다. 여러 가게가 함께 확정되면 골목에 불이 켜졌다고 표시합니다.",
  "확정까지": "골목의 연장영업이 확정되려면 더 필요한 예약 팀 수입니다. 0이 되면 예약과 영업이 함께 확정됩니다.",
  "첫 점등 묶음": "골목이 처음 켜지는 데 필요한 가게 묶음만 센 숫자입니다. 다른 가게가 먼저 열려야 조건이 맞는 가게의 예약은, 그 가게가 묶음에 들어올 때 셈에 들어갑니다. 그래서 전체 예약 수와 다를 수 있습니다.",
  팀: "1팀은 예약 1건입니다. 한 팀에 몇 명이 오는지는 따로 적습니다.",
  예약금: "시범 기간에는 예약금이 없습니다(0원). 카드 등록도 필요 없고, 식대는 식사한 뒤에 냅니다. 골목이 열리지 않으면 예약은 자동으로 취소됩니다. 확정 전에는 언제든, 확정된 뒤에는 공연이 시작되기 전까지 취소할 수 있습니다. 그 뒤 연락 없이 오지 않으면 노쇼로 기록되고, 2번째는 경고, 3번째부터는 다음 예약에 보증금을 겁니다(금액은 시범 운영 결과로 정합니다).",
  실수령: "매출에서 식재료 원가, 수수료, 연장 시간 인건비와 공과금을 뺀 뒤 사장님에게 남는 돈입니다.",
  손익분기: "남는 돈이 0원이 되는 지점입니다. 예약이 이보다 많으면 이익, 적으면 손해입니다.",
  노쇼: "확정된 예약에 연락 없이 오지 않는 것입니다. 계정에 기록됩니다. 2번째는 경고, 3번째부터는 다음 예약에 보증금을 걸어야 합니다. 금액은 시범 운영 결과로 정합니다. 확정 뒤 취소는 공연 시작 전까지만 받고, 취소되면 사장님에게 바로 알리고 자리를 다시 엽니다. 이 시연은 로그인 없이 기기별로 기록하며, 본 운영에서는 휴대폰 본인 확인을 거친 계정에 기록합니다(계획).",
  "골목 야간 영업률": "골목 점포 가운데 오늘 밤 연장영업이 확정된 곳의 비율입니다.",
  "전체 야간 영업률": "모든 골목의 점포 가운데 오늘 밤 연장영업이 확정된 곳의 비율입니다.",
  "연장 참여 전환율": "안내를 받은 점포 가운데 약정을 건 곳의 비율입니다.",
  "점포 확정률": "약정을 건 점포 가운데 실제로 조건이 맞아 확정된 곳의 비율입니다.",
  이행률: "확정된 예약 가운데 손님이 실제로 가게에 온 비율입니다.",
  "확정 근접도": "확정까지 남은 예약이 적을수록 높은 점수입니다. 조금만 더 모으면 열리는 골목을 먼저 보여 주기 위한 값입니다.",
};

/** 낯선 말 옆에 붙는 물음표. 누르면 풀이가 나온다. */
export function Help({ k }: { k: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  if (!GLOSS[k]) return null;
  return (
    <span ref={ref} className="relative inline-block align-middle">
      <button
        type="button"
        aria-label={`${k} 뜻 보기`}
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="ml-1 grid h-[1.15rem] w-[1.15rem] place-items-center rounded-full border border-dim/50 bg-panel text-xs font-bold leading-none text-dim hover:border-glow2 hover:text-glow2"
      >
        ?
      </button>
      {open && (
        <span id={id} role="note" className="absolute left-1/2 top-full z-40 mt-2 block w-64 max-w-[78vw] -translate-x-1/2 rounded-xl border border-line bg-panel p-3 text-left text-xs font-normal leading-5 text-ink shadow-[0_12px_30px_rgba(21,27,48,0.18)]">
          <b className="mb-0.5 block text-glow2">{k}</b>
          {GLOSS[k]}
        </span>
      )}
    </span>
  );
}
