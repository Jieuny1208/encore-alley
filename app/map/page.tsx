"use client";
import { ALLEYS, STAGE } from "@/lib/seed";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Card, Loading, Shell, Tag } from "@/components/ui";
import { useLive } from "@/lib/client";
import type { AlleySummary } from "@/lib/views";
import { Nearby, useEvents } from "@/components/nearby";

const AlleyMap = dynamic(() => import("@/components/alley-map"), { ssr: false, loading: () => <div className="h-[340px] w-full animate-pulse rounded-xl bg-panel2 lg:h-[520px]" /> });

type Crowd = { area: string; level: string | null; min: number | null; max: number | null; time: string | null };

const LEVEL: Record<string, string> = { 여유: "#0c8f61", 보통: "#d99a00", "약간 붐빔": "#e8700a", 붐빔: "#cf3d3d" };

const isOn = (a: AlleySummary) => a.phase === "confirmed" || (a.phase === "open" && a.lit > 0);
const href = (path: string, id: string) => `${path}?alley=${id}`;

export default function MapPage() {
  const { data, error } = useLive<{ alleys: AlleySummary[] }>("role=alleys");
  const [crowd, setCrowd] = useState<{ areas: Crowd[]; sampleKey: boolean } | null>(null);
  const [crowdErr, setCrowdErr] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const events = useEvents();
  useEffect(() => {
    fetch("/api/crowd").then((r) => r.json()).then(setCrowd).catch(() => setCrowdErr(true));
  }, []);

  if (!data) return <Shell title="열린 골목 지도"><Loading error={error} /></Shell>;
  const of = (area: string) => crowd?.areas.find((a) => a.area === area) ?? null;
  const onCount = data.alleys.filter(isOn).length;
  const dots = Object.values(events?.byAlley ?? {}).flat().filter((e, i, all) => all.findIndex((v) => v.title === e.title && v.place === e.place) === i);

  return (
    <Shell title="열린 골목 지도" sub={`골목 ${data.alleys.length}곳 · 오늘 밤 불이 켜진 골목 ${onCount}곳`}>
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <Card className="p-3 lg:sticky lg:top-20">
          <AlleyMap
            alleys={data.alleys.map((a) => ({ id: a.id, name: a.name, district: a.district, lat: a.lat, lng: a.lng, on: isOn(a) }))}
            events={dots}
            sel={sel}
            onSelect={(id) => {
              setSel(id);
              document.getElementById("alley-" + id)?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 pt-3 text-xs text-dim">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-glow" />불이 켜진 골목</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8f9ab8]" />예약 모으는 중</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#3b6fd4]" />오늘 주변 행사{dots.length > 0 && ` ${dots.length}건`}</span>
          </div>
        </Card>

        <ul className="flex flex-col gap-3">
          {data.alleys.map((a) => {
            const on = isOn(a);
            const c = of(a.area);
            return (
              <li key={a.id} id={"alley-" + a.id} onMouseEnter={() => setSel(a.id)}>
                <Card glow={on} className={sel === a.id && !on ? "border-dim" : ""}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold">{a.name} <span className="ml-1 text-xs font-normal text-dim">{a.district}</span></h2>
                    <div className="flex shrink-0 gap-1.5">
                      <Tag tone={a.stage === "live" ? "ok" : "dim"}>{STAGE[a.stage]}</Tag>
                      <Tag tone={on ? "glow" : "dim"}>{a.phase === "confirmed" ? "오늘 밤 확정" : a.phase === "failed" ? "무산" : a.lit > 0 ? "조건 충족" : `확정까지 ${a.need > 0 ? a.need : "–"}팀`}</Tag>
                    </div>
                  </div>
                  <p className="mt-2 text-[0.8125rem] leading-6">
                    {ALLEYS[a.id].close && <span className="mr-1.5 font-bold text-glow2">22시 전 종료 {ALLEYS[a.id].close!.rate}%</span>}
                    <span className="text-ink/80">{ALLEYS[a.id].why}</span>
                  </p>
                  <p className="mt-1.5 text-sm text-dim">
                    {on ? `가게 ${a.lit}곳 영업 · 남은 자리 ${a.seatsLeft}팀 · ${a.event.openHours}` : `${a.event.venue} ${a.event.title} ${a.event.endsAt} 종료 · 약정 ${a.pledged}/${a.shopCount}곳`}
                  </p>
                  <CrowdLine c={c} loading={!crowd && !crowdErr} />
                  <Nearby data={events} alley={a.id} max={2} />
                  <div className="mt-3 flex gap-2 text-sm">
                    <Link href={href("/audience", a.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-glow px-3 font-bold text-[#1a1200] hover:bg-[#ffbd4d]">예약하기 <Icon name="arrow" /></Link>
                    <Link href={href("/owner", a.id)} className="inline-flex min-h-10 items-center rounded-lg border border-line bg-panel2 px-3 font-medium hover:border-dim/60">사장님 약정</Link>
                  </div>
                </Card>
              </li>
            );
          })}
          <li className="text-xs leading-5 text-dim">
            예약·약정에 쓰는 공연 일정과 약정 조건은 시연용 가상 자료이고, 가게는 실제 가게(제휴 전)입니다. 「오늘 주변에서 열리는 실제 행사」는 서울 열린데이터광장 「서울시 문화행사 정보」(OA-15486)의 오늘 자료이며, 골목 중심에서 1.5km 안의 행사를 보여 줍니다. 지도: © OpenStreetMap 기여자.
            실시간 인구: 서울 열린데이터광장 「서울 실시간 도시데이터」(OA-21285).
            {crowd?.sampleKey && " 지금은 공개 시험용 키라서 광화문·덕수궁만 표시됩니다. 인증키를 넣으면 나머지도 표시됩니다."}
            {crowdErr && " 실시간 인구를 불러오지 못했습니다."}
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-panel p-4">
          <p className="text-sm leading-6"><b>우리 골목은 지도에 없나요?</b> <span className="text-dim">상인회·대표 점주·자치구가 골목 단위로 신청할 수 있습니다.</span></p>
          <Link href="/join" className="inline-flex min-h-10 shrink-0 items-center rounded-xl bg-ink px-4 text-sm font-bold text-white hover:bg-[#232b4a]">우리 골목도 신청하기</Link>
        </div>
      </div>
    </Shell>
  );
}

function CrowdLine({ c, loading }: { c: Crowd | null; loading: boolean }) {
  if (loading) return <p className="mt-2 text-xs text-dim">실시간 인구 불러오는 중…</p>;
  if (!c?.level) return <p className="mt-2 text-xs text-dim">실시간 인구: 인증키 연결 후 표시</p>;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-dim">
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: LEVEL[c.level] ?? "#8f9ab8" }} />
      실시간 인구 <b className="text-ink">{c.level}</b>
      {c.min != null && c.max != null && <span className="tabular-nums">{c.min.toLocaleString("ko-KR")}~{c.max.toLocaleString("ko-KR")}명</span>}
      {c.time && <span>{c.time.slice(11)} 기준</span>}
    </p>
  );
}
