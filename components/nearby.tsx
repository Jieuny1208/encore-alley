"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type NearEvent = { title: string; kind: string; place: string; time: string; link: string | null; free: boolean; lat: number; lng: number; dist: number; user?: boolean };
export type EventsData = { day: string; byAlley: Record<string, NearEvent[]>; totals?: Record<string, { all: number; show: number }>; ok: boolean };

/** 오늘 골목 주변에서 열리는 실제 행사 (서울시 문화행사 정보) */
export function useEvents() {
  const [data, setData] = useState<EventsData | null>(null);
  useEffect(() => {
    fetch("/api/events").then((r) => r.json()).then(setData).catch(() => setData({ day: "", byAlley: {}, ok: false }));
  }, []);
  return data;
}

const far = (m: number) => (m < 1000 ? `${Math.max(50, Math.round(m / 50) * 50)}m` : `${(m / 1000).toFixed(1)}km`);

export function Nearby({ data, alley, max = 3, title = "오늘 주변에서 열리는 실제 행사" }: { data: EventsData | null; alley: string; max?: number; title?: string }) {
  if (!data) return <p className="mt-3 text-xs text-dim">오늘 주변 행사 불러오는 중…</p>;
  const list = data.byAlley[alley] ?? [];
  // 공공 자료에는 팝업·소규모 공연이 거의 없다. 주최자가 직접 올리는 길을 함께 안내한다
  const more = <Link href={`/events/new?alley=${alley}`} className="font-bold text-glow2 underline underline-offset-2">팝업·소규모 공연 등록하기</Link>;
  const all = data.totals?.[alley]?.all ?? list.length; // 첫 화면·지도와 같은 기준 (1.5km 안 전체)
  if (!data.ok && list.length === 0) return <p className="mt-3 text-xs text-dim">오늘 주변 행사를 불러오지 못했습니다.</p>;
  if (list.length === 0) return <p className="mt-3 text-xs text-dim">오늘 1.5km 안에서 열리는 등록 행사가 없습니다. {more}</p>;
  return (
    <div className="mt-3 rounded-xl border border-line/70 bg-panel2/60 p-3">
      <p className="text-[0.6875rem] font-bold text-dim">{title} <span className="font-normal">· 서울시 문화행사 정보</span></p>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {list.slice(0, max).map((e) => (
          <li key={e.title + e.place} className="text-xs leading-5">
            <span className="mr-1.5 inline-block rounded bg-panel px-1.5 text-[0.625rem] text-dim ring-1 ring-line">{e.kind}</span>
            {e.user && <span className="mr-1.5 inline-block rounded bg-ok/15 px-1.5 text-[0.625rem] font-bold text-ok">주최자 등록</span>}
            {e.link ? <a href={e.link} target="_blank" rel="noopener noreferrer" className="font-medium underline decoration-line underline-offset-2 hover:decoration-dim">{e.title}</a> : <span className="font-medium">{e.title}</span>}
            <span className="block text-[0.6875rem] text-dim">{e.place}{e.user ? "" : ` · ${far(e.dist)}`}{e.time ? ` · ${e.time.length > 34 ? e.time.slice(0, 34) + "…" : e.time}` : ""}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[0.6875rem] text-dim">{all > Math.min(max, list.length) ? `외 ${all - Math.min(max, list.length)}건 · ` : ""}1.5km 안 오늘 모두 {all}건 (전시·낮 행사 포함)</p>
      <p className="mt-1 text-[0.6875rem] leading-5 text-dim">서울시에 등록된 공공 문화행사만 자동으로 가져옵니다. 팝업·소규모 공연은 주최자가 직접 올립니다. {more}</p>
    </div>
  );
}
