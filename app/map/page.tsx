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

type Me = { lat: number; lng: number };
// 두 지점 사이 직선거리(km)
const km = (a: Me, b: Me) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};
const far = (d: number) => (d < 1 ? `${Math.round(d * 100) * 10}m` : `${d.toFixed(1)}km`);
// 걸어서 걸리는 시간 어림: 직선거리에 1.3을 곱해 길을 돌아가는 만큼 더하고, 1분에 67m(시속 4km)로 나눈다. 5km를 넘으면 적지 않는다
const walk = (d: number) => (d <= 5 ? `, 걸어서 약 ${Math.max(1, Math.round((d * 1000 * 1.3) / 67))}분` : "");

type Crowd = { area: string; level: string | null; min: number | null; max: number | null; time: string | null };

const LEVEL: Record<string, string> = { 여유: "#0c8f61", 보통: "#d99a00", "약간 붐빔": "#e8700a", 붐빔: "#cf3d3d" };

const inSeoul = (p: Me) => p.lat > 37.3 && p.lat < 37.8 && p.lng > 126.6 && p.lng < 127.4;
const isOn = (a: AlleySummary) => a.phase === "confirmed" || (a.phase === "open" && a.lit > 0);
const href = (path: string, id: string) => `${path}?alley=${id}`;

export default function MapPage() {
  const { data, error } = useLive<{ alleys: AlleySummary[] }>("role=alleys");
  const [crowd, setCrowd] = useState<{ areas: Crowd[]; sampleKey: boolean } | null>(null);
  const [crowdErr, setCrowdErr] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [only, setOnly] = useState<string | null>(null); // 지도에서 누른 골목. 그 골목 카드만 보여 준다
  const [me, setMe] = useState<Me | null>(null); // 내 위치. 이 기기 안에서만 쓰고 서버로 보내지 않는다
  const [loc, setLoc] = useState<"idle" | "busy" | "denied" | "fail" | "none">("idle");
  const locate = () => {
    if (!("geolocation" in navigator)) return setLoc("none");
    setLoc("busy");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
        setOnly(null);
        setLoc("idle");
      },
      (e) => setLoc(e.code === e.PERMISSION_DENIED ? "denied" : "fail"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };
  const events = useEvents();
  useEffect(() => {
    fetch("/api/crowd").then((r) => r.json()).then(setCrowd).catch(() => setCrowdErr(true));
  }, []);

  if (!data) return <Shell title="열린 골목 지도"><Loading error={error} /></Shell>;
  const of = (area: string) => crowd?.areas.find((a) => a.area === area) ?? null;
  const onCount = data.alleys.filter(isOn).length;
  const picked = data.alleys.find((a) => a.id === only) ?? null;
  const dist = (a: AlleySummary) => (me ? km(me, a) : null);
  // 내 위치를 찾았으면 가까운 골목부터 보여 준다
  const sorted = me ? [...data.alleys].sort((a, b) => km(me, a) - km(me, b)) : data.alleys;
  const shown = picked ? [picked] : sorted;
  const nearest = me ? sorted[0] : null;
  const dots = Object.values(events?.byAlley ?? {}).flat().filter((e, i, all) => all.findIndex((v) => v.title === e.title && v.place === e.place) === i);

  return (
    <Shell title="열린 골목 지도" sub={`골목 ${data.alleys.length}곳 · 오늘 밤 불이 켜진 골목 ${onCount}곳`}>
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <Card className="p-3 lg:sticky lg:top-20">
          <AlleyMap
            alleys={data.alleys.map((a) => ({ id: a.id, name: a.name, district: a.district, lat: a.lat, lng: a.lng, on: isOn(a) }))}
            events={dots}
            sel={sel}
            me={me}
            onSelect={(id) => {
              setSel(id);
              setOnly(id);
              document.getElementById("alley-list")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1 pt-3">
            <button type="button" onClick={locate} disabled={loc === "busy"} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-panel2 px-3 text-sm font-bold hover:border-dim/60 disabled:opacity-60">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
              {loc === "busy" ? "내 위치 찾는 중…" : me ? "내 위치 다시 찾기" : "내 위치 찾기"}
            </button>
            <p className="min-w-0 flex-1 text-xs leading-5 text-dim" aria-live="polite">
              {loc === "denied" && <span className="text-bad">위치 권한이 꺼져 있어요. 브라우저 주소창의 위치 설정에서 허용한 뒤 다시 눌러 주세요.</span>}
              {loc === "fail" && <span className="text-bad">위치를 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.</span>}
              {loc === "none" && <span className="text-bad">이 브라우저는 위치 찾기를 지원하지 않아요.</span>}
              {(loc === "idle" || loc === "busy") && me && nearest && (
                <>가장 가까운 골목은 <b className="text-ink">{nearest.name}</b>({far(km(me, nearest))}{walk(km(me, nearest))})입니다.{!inSeoul(me) && " 서울 밖이라 지도는 그대로 두었어요."}</>
              )}
              {(loc === "idle" || loc === "busy") && !me && "가까운 골목부터, 걸어서 몇 분인지와 함께 보여 드려요. 위치는 이 기기 안에서만 쓰고 서버로 보내지 않습니다."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 pt-3 text-xs text-dim">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-glow" />불이 켜진 골목</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8f9ab8]" />예약 모으는 중</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#3b6fd4]" />오늘 주변 행사{dots.length > 0 && ` ${dots.length}건`}</span>
          </div>
        </Card>

        <ul id="alley-list" className="flex scroll-mt-24 flex-col gap-3">
          {picked && (
            <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-glow/50 bg-glow/10 px-4 py-2.5">
              <p className="text-sm"><b>{picked.name}</b> <span className="text-dim">골목만 보는 중</span></p>
              <button type="button" onClick={() => setOnly(null)} className="inline-flex min-h-10 items-center rounded-lg border border-line bg-panel px-3 text-sm font-bold hover:border-dim/60">전체 보기 ({data.alleys.length}곳)</button>
            </li>
          )}
          {!picked && (
            <li className="text-xs leading-5 text-dim">지도에서 골목 위치를 누르면 그 골목만 보여 줍니다.</li>
          )}
          {shown.map((a) => {
            const on = isOn(a);
            const c = of(a.area);
            return (
              <li key={a.id} id={"alley-" + a.id} onMouseEnter={() => setSel(a.id)}>
                <Card glow={on} className={sel === a.id && !on ? "border-dim" : ""}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold">{a.name} <span className="ml-1 text-xs font-normal text-dim">{a.district}{dist(a) != null && ` · 내 위치에서 ${far(dist(a)!)}${walk(dist(a)!)}`}</span></h2>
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
