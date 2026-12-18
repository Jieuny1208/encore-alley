"use client";
import { useEffect, useState } from "react";
import { Card } from "./ui";
import { ALLEYS } from "@/lib/seed";

type Crowd = { area: string; level: string | null; min: number | null; max: number | null; time: string | null };
const man = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(1)}만 명` : `${n.toLocaleString("ko-KR")}명`);

/**
 * 골목별 '일찍 닫는 비율'과 '지금 사람 수'를 나란히 본다.
 * 사람은 많은데 일찍 닫는 골목이 연장영업을 먼저 모을 곳이다.
 * 닫는 비율은 팀이 조사한 골목만 있고, 사람 수는 서울 실시간 도시데이터 값이다.
 */
export function CloseVsCrowd() {
  const [crowd, setCrowd] = useState<Crowd[] | null>(null);
  useEffect(() => {
    fetch("/api/crowd").then((r) => r.json()).then((j) => setCrowd(j.areas)).catch(() => setCrowd([]));
  }, []);
  const rows = Object.entries(ALLEYS).map(([id, a]) => {
    const c = crowd?.find((v) => v.area === a.area);
    const people = c?.min && c?.max ? Math.round((c.min + c.max) / 2) : null;
    return { id, name: a.name, close: a.close?.rate ?? null, n: a.close?.n ?? null, people, level: c?.level ?? null };
  });
  const top = Math.max(1, ...rows.map((r) => r.people ?? 0));
  const time = crowd?.find((c) => c.time)?.time?.slice(11, 16);
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold">일찍 닫는 비율과 지금 사람 수</h2>
        <p className="text-xs text-dim">사람은 많은데 일찍 닫는 골목이 먼저 모을 곳입니다</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.6875rem] text-dim">
        <span><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-glow align-middle" />22시 전에 닫는 외식업 비율</span>
        <span><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-[#3b6fd4] align-middle" />지금 사람 수{time ? ` (${time} 기준)` : ""}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[6.5rem_1fr] items-center gap-x-3 text-xs sm:grid-cols-[9rem_1fr]">
            <span className="truncate font-medium">{r.name}</span>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-panel2">{r.close !== null && <div className="h-full rounded-full bg-glow" style={{ width: `${r.close}%` }} />}</div>
                <span className="w-24 shrink-0 text-right tabular-nums">{r.close !== null ? <><b>{r.close}%</b> <span className="text-dim">({r.n}곳)</span></> : <span className="text-dim">조사 전</span>}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-panel2">{r.people !== null && <div className="h-full rounded-full bg-[#3b6fd4]" style={{ width: `${Math.max(3, (r.people / top) * 100)}%` }} />}</div>
                <span className="w-24 shrink-0 text-right tabular-nums">{crowd === null ? <span className="text-dim">불러오는 중</span> : r.people !== null ? <><b>{man(r.people)}</b> <span className="text-dim">{r.level}</span></> : <span className="text-dim">자료 없음</span>}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.6875rem] leading-5 text-dim">
        닫는 비율: 팀 공개 영업시간 조사(2026.12.4.·12.18., 영업시간이 공개된 가게 기준). 사람 수: 서울 열린데이터광장 「서울 실시간 도시데이터」의 추정 인구 최솟값·최댓값의 가운데 값. 두 값은 기준 시각이 달라 인과를 뜻하지 않습니다.
      </p>
    </Card>
  );
}
