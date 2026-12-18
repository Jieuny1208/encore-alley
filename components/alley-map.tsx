"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LeafletMap } from "leaflet";

export type MapAlley = { id: string; name: string; district: string; lat: number; lng: number; on: boolean };
// 이웃 골목과 이름표가 겹치지 않게 왼쪽에 다는 골목
const LEFT = new Set(["gwanghwamun", "seongsu", "jamsil"]);
export type MapEvent = { title: string; place: string; lat: number; lng: number };

/** 실제 지도(오픈스트리트맵) 위에 골목과 오늘의 주변 행사를 찍는다. */
export default function AlleyMap({ alleys, events, sel, onSelect }: { alleys: MapAlley[]; events: MapEvent[]; sel: string | null; onSelect: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const lib = useRef<typeof import("leaflet") | null>(null);
  const pick = useRef(onSelect);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    pick.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let dead = false;
    import("leaflet").then((m) => {
      if (dead || !box.current || map.current) return;
      const L = m.default;
      lib.current = L;
      const mp = L.map(box.current, { scrollWheelZoom: false, attributionControl: true, zoomSnap: 0.25 }).setView([37.548, 127.01], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> 기여자' }).addTo(mp);
      layer.current = L.layerGroup().addTo(mp);
      map.current = mp;
      setReady(true);
    });
    return () => {
      dead = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // 처음 한 번 모든 골목이 보이게 맞춘다
  const fitted = useRef(false);
  const sig = alleys.map((a) => `${a.id}${a.on ? 1 : 0}`).join(",") + "|" + events.length + "|" + sel;
  useEffect(() => {
    const L = lib.current;
    if (!ready || !L || !map.current || !layer.current) return;
    layer.current.clearLayers();
    for (const e of events) {
      L.circleMarker([e.lat, e.lng], { radius: 4, color: "#ffffff", weight: 1, fillColor: "#3b6fd4", fillOpacity: 0.85 })
        .bindTooltip(`${e.title} · ${e.place}`, { direction: "top" })
        .addTo(layer.current);
    }
    for (const a of alleys) {
      const picked = sel === a.id;
      if (a.on) L.circleMarker([a.lat, a.lng], { radius: 20, stroke: false, fillColor: "#f7a51c", fillOpacity: 0.3, interactive: false }).addTo(layer.current);
      L.circleMarker([a.lat, a.lng], { radius: picked ? 11 : 9, color: picked ? "#151b30" : "#ffffff", weight: picked ? 3 : 2, fillColor: a.on ? "#f7a51c" : "#7d89ab", fillOpacity: 1 })
        .bindTooltip(a.district, { permanent: true, direction: LEFT.has(a.id) ? "left" : "right", offset: [LEFT.has(a.id) ? -10 : 10, 0], className: "alley-label" })
        .on("click", () => pick.current(a.id))
        .addTo(layer.current);
    }
    if (!fitted.current && alleys.length) {
      map.current.fitBounds(L.latLngBounds(alleys.map((a) => [a.lat, a.lng] as [number, number])), { paddingTopLeft: [34, 30], paddingBottomRight: [34, 30] });
      fitted.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, sig]);

  return <div ref={box} role="img" aria-label="서울 지도. 골목 열한 곳의 위치와 점등 여부, 오늘 주변에서 열리는 행사" className="relative z-0 isolate h-[340px] w-full overflow-hidden rounded-xl bg-panel2 lg:h-[520px]" />;
}
