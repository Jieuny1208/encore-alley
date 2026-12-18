"use client";
import { useEffect, useState } from "react";
import { Help } from "@/components/term";
import { Card, Tag } from "@/components/ui";
import { useEvents } from "@/components/nearby";
import type { GuView } from "@/lib/views";

type Crowd = { area: string; level: string | null; min: number | null; max: number | null; time: string | null };
const LEVEL: Record<string, number> = { 여유: 0, 보통: 1, "약간 붐빔": 2, 붐빔: 3 };

/**
 * 오늘 밤 어느 골목부터 약정을 모을지 정하는 순위.
 * 수요(실시간 인구 30 + 오늘 주변 행사 20) + 준비(약정 참여율 30 + 확정까지 남은 예약 20) = 100점. 가중치는 가정값이다.
 */
export function Tonight({ rows }: { rows: GuView["rows"] }) {
  const events = useEvents();
  const [crowd, setCrowd] = useState<Crowd[] | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/crowd").then((r) => r.json()).then((j) => setCrowd(j.areas)).catch(() => setCrowd([]));
    load();
    const t = setInterval(load, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  if (!events || !crowd) return <Card><p className="text-sm text-dim">오늘 밤 추천 골목 계산 중…</p></Card>;

  const scored = rows
    .map((r) => {
      const c = crowd.find((v) => v.area === r.area) ?? null;
      const lv = c?.level ? LEVEL[c.level] ?? null : null;
      const ev = events.totals?.[r.id]?.all ?? events.byAlley[r.id]?.length ?? 0;
      const pCrowd = lv === null ? 0 : lv * 10;
      const pEvent = Math.min(20, ev * 2);
      const pJoin = r.shopCount ? Math.round((r.pledged / r.shopCount) * 30) : 0;
      const pNear = r.phase === "confirmed" ? 20 : Math.max(0, 20 - r.need * 5);
      return { r, c, ev, pCrowd, pEvent, pJoin, pNear, score: pCrowd + pEvent + pJoin + pNear };
    })
    .sort((a, b) => b.score - a.score);
  const time = crowd.find((c) => c.time)?.time?.slice(11, 16);

  return (
    <Card glow>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold">오늘 밤 먼저 열 골목</h2>
        <p className="text-[0.6875rem] text-dim">실시간 인구{time ? ` ${time} 기준` : ""} · 오늘 문화행사 · 약정 현황</p>
      </div>
      <ol className="mt-3 flex flex-col gap-2.5">
        {scored.map((s, i) => (
          <li key={s.r.id} className={`rounded-xl border p-3 ${i === 0 ? "border-glow/60 bg-glow/10" : "border-line/70"}`}>
            <div className="flex items-center gap-3">
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${i === 0 ? "bg-glow text-ink" : "bg-panel2 text-dim"}`}>{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{s.r.name} <span className="text-xs font-normal text-dim">{s.r.district}</span></p>
                <p className="mt-0.5 text-[0.6875rem] leading-5 text-dim">
                  인구 {s.c?.level ?? "자료 없음"} · 주변 행사 {s.ev}건 · 약정 {s.r.pledged}/{s.r.shopCount}곳 · {s.r.phase === "confirmed" ? "확정됨" : s.r.need > 0 ? `확정까지 예약 ${s.r.need}팀` : "조건 충족"}
                </p>
              </div>
              <span className="shrink-0 text-right">
                <span className="block text-lg font-extrabold tabular-nums">{s.score}</span>
                <span className="block text-[0.625rem] text-dim">/ 100</span>
              </span>
            </div>
            <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-panel2" aria-hidden>
              <span style={{ width: `${s.pCrowd}%` }} className="bg-[#3b6fd4]" />
              <span style={{ width: `${s.pEvent}%` }} className="bg-[#7fa3e8]" />
              <span style={{ width: `${s.pJoin}%` }} className="bg-glow" />
              <span style={{ width: `${s.pNear}%` }} className="bg-[#f9cf86]" />
            </div>
            {i === 0 && <p className="mt-2 text-xs"><Tag tone="glow">추천</Tag> <span className="ml-1">{s.r.phase === "confirmed" ? "이미 확정된 골목입니다. 현장 안내에 집중하세요." : s.r.pledged < s.r.shopCount ? `미참여 ${s.r.shopCount - s.r.pledged}곳에 약정 안내를 먼저 보내세요.` : "관객 예약 안내를 먼저 보내세요."}</span></p>}
          </li>
        ))}
      </ol>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] text-dim">
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#3b6fd4]" />실시간 인구 30</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#7fa3e8]" />오늘 주변 행사 20</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-glow" />약정 참여율 30</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#f9cf86]" />확정 근접도 20<Help k="확정 근접도" /></span>
      </p>
      <p className="mt-1.5 text-[0.6875rem] leading-5 text-dim">인구와 행사는 서울 열린데이터광장의 실제 자료, 약정·예약은 시연용 가상 자료입니다. 가중치는 시범 운영 전 가정값이며, 인구는 조회 시각 기준이라 밤 시간대와 다를 수 있습니다.</p>
    </Card>
  );
}
