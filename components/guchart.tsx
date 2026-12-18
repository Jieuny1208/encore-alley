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
  }).sort((x, y) => (y.close ?? -1) - (x.close ?? -1)); // 멘토 피드백: 일찍 닫는 골목부터 먼저 연다
  const top = Math.max(1, ...rows.map((r) => r.people ?? 0));
  const time = crowd?.find((c) => c.time)?.time?.slice(11, 16);
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold">일찍 닫는 비율 순위</h2>
        <p className="text-sm text-dim">22시 전에 닫는 비율이 높은 순 · 위 「오늘 밤 먼저 열 골목」은 여기에 인구·행사·약정을 더한 점수</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-dim">
        <span><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-glow align-middle" />22시 전에 닫는 외식업 비율</span>
        <span><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-[#3b6fd4] align-middle" />지금 사람 수{time ? ` (${time} 기준)` : ""}</span>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {rows.map((r, i) => (
          <li key={r.id} className="grid grid-cols-[7.5rem_1fr] items-center gap-x-3 text-xs sm:grid-cols-[10rem_1fr]">
            <span className="truncate font-medium"><b className="mr-1.5 tabular-nums text-glow2">{i + 1}</b>{r.name}</span>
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
      <p className="mt-3 text-xs leading-5 text-dim">
        닫는 비율: 팀 공개 영업시간 조사(2026.12.4.·12.18., 영업시간이 공개된 가게 기준). 사람 수: 서울 열린데이터광장 「서울 실시간 도시데이터」의 추정 인구 최솟값·최댓값의 가운데 값. 두 값은 기준 시각이 달라 인과를 뜻하지 않습니다.
      </p>
    </Card>
  );
}

// 월별 추이 예시. 시범 운영 전이라 실제 값이 없어, 화면 모양을 보여 주는 예시 값이다
const MONTHS = [
  { m: "1월", v: 12 }, { m: "2월", v: 18 }, { m: "3월", v: 25 }, { m: "4월", v: 31 }, { m: "5월", v: 38 }, { m: "6월", v: 44 },
];

/** 자치구가 달마다 보는 화면: 골목 야간 영업률이 어떻게 변하는지 */
export function MonthlyTrend() {
  const top = Math.max(...MONTHS.map((x) => x.v));
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold">월별 추이 · 골목 야간 영업률</h2>
        <span className="rounded-full bg-panel2 px-2.5 py-0.5 text-xs font-bold text-dim">예시 값 · 시범 운영 전</span>
      </div>
      <ol className="mt-4 flex h-36 items-end gap-2 sm:gap-4" aria-label="월별 골목 야간 영업률 예시">
        {MONTHS.map((x) => (
          <li key={x.m} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-sm font-extrabold tabular-nums">{x.v}%</span>
            <span className="w-full rounded-t-md bg-gradient-to-t from-[#ff9d1f] to-[#ffd98a]" style={{ height: `${(x.v / top) * 70}%` }} />
            <span className="text-xs text-dim">{x.m}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs leading-5 text-dim">화면 모양을 보여 주는 예시입니다. 시범 운영을 시작하면 달마다 실제 영업률·확정률·이행률이 쌓입니다.</p>
    </Card>
  );
}
