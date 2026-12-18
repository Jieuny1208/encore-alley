import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// 링크를 공유했을 때 보이는 미리보기 그림. 첫 화면 배너(밤 골목 + 네온 제목 + 노란 띠)와 같은 모습으로 그린다.
export const alt = "앙코르 골목 — 밤 10시, 불 꺼진 골목. 예약 하나로 골목을 깨웁니다. 불 켜진 골목 가게 사이에 서울시 캐릭터 해치가 서 있는 그림.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 골목 한 줄: 꺼진 가게에서 켜진 가게로 이어지고, 그 사이 빈자리에 해치가 선다.
// 해치(서울특별시, 공공누리 제4유형)는 원본 그림을 비율 그대로 줄여서만 놓는다. 자르거나 색을 바꾸거나 다른 그림·글자와 겹치지 않는다.
type Item = { shop: true; w: number; h: number; on: boolean } | { shop: false; file: "sit" | "idea" | "basic"; w: number; h: number };
const ROW: Item[] = [
  { shop: true, w: 110, h: 140, on: false }, { shop: true, w: 96, h: 118, on: false },
  { shop: false, file: "sit", w: 107, h: 130 }, // 원본 427×518
  { shop: true, w: 128, h: 168, on: true }, { shop: true, w: 100, h: 124, on: true },
  { shop: false, file: "idea", w: 104, h: 170 }, // 원본 432×705
  { shop: true, w: 132, h: 178, on: true }, { shop: true, w: 106, h: 134, on: true },
  { shop: false, file: "basic", w: 126, h: 140 }, // 원본 519×575
];
const STARS = [[70, 60, 3], [210, 120, 2], [360, 48, 2], [520, 96, 3], [700, 54, 2], [860, 110, 2], [1010, 60, 3], [1130, 130, 2], [940, 36, 2], [150, 190, 2]];

export default async function Image() {
  const [bold, medium, icon, sit, idea, basic] = await Promise.all([
    readFile(join(process.cwd(), "assets/Pretendard-ExtraBold.otf")),
    readFile(join(process.cwd(), "assets/Pretendard-Medium.otf")),
    readFile(join(process.cwd(), "app/icon.svg")),
    readFile(join(process.cwd(), "public/haechi/sit.png")),
    readFile(join(process.cwd(), "public/haechi/idea.png")),
    readFile(join(process.cwd(), "public/haechi/basic.png")),
  ]);
  const haechi = { sit, idea, basic } as const;
  const mark = `data:image/svg+xml;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: "linear-gradient(160deg, #05070d 0%, #0b0f1e 45%, #2a1250 100%)", fontFamily: "Pretendard", color: "#eef1fa" }}>
        {/* 밤하늘과 골목 불빛 */}
        <div style={{ position: "absolute", left: 560, top: 250, width: 760, height: 520, display: "flex", background: "radial-gradient(circle, rgba(255,176,25,0.34) 0%, rgba(255,90,60,0.12) 30%, rgba(255,90,60,0) 54%)" }} />
        {STARS.map(([x, y, r], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: 99, background: "#fff3c4", opacity: 0.75, display: "flex" }} />
        ))}

        {/* 해치 출처 표기 */}
        <div style={{ position: "absolute", right: 40, top: 30, display: "flex", fontSize: 17, fontWeight: 500, color: "rgba(238,241,250,0.62)" }}>캐릭터 「해치」 ⓒ 서울특별시</div>

        {/* 이름 */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "54px 72px 0" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} width={64} height={64} alt="" />
          <div style={{ display: "flex", fontSize: 38, fontWeight: 800, letterSpacing: -0.5 }}>앙코르 골목</div>
          <div style={{ display: "flex", marginLeft: 10, padding: "8px 18px", borderRadius: 99, border: "2px solid rgba(255,195,90,0.55)", color: "#ffc35a", fontSize: 22, fontWeight: 800 }}>공연 끝난 밤, 불 켜지는 골목</div>
        </div>

        {/* 큰 제목: 첫 화면과 같은 두 줄 */}
        <div style={{ display: "flex", flexDirection: "column", padding: "46px 72px 0" }}>
          <div style={{ display: "flex", fontSize: 66, fontWeight: 800, letterSpacing: -2, color: "rgba(255,255,255,0.42)", textDecoration: "line-through", textDecorationColor: "rgba(255,255,255,0.5)" }}>밤 10시, 불 꺼진 골목.</div>
          <div style={{ display: "flex", marginTop: 6, fontSize: 84, fontWeight: 800, letterSpacing: -3, color: "#ffd27a", textShadow: "0 0 8px #ffb019, 0 0 24px rgba(255,150,20,0.85)" }}>예약 하나로 골목을 깨웁니다.</div>
        </div>

        {/* 골목 가게들 */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 18 }}>
          {ROW.map((s, i) =>
            s.shop ? (
              <div key={i} style={{ width: s.w, height: s.h, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", borderRadius: "10px 10px 0 0", background: s.on ? "#1d1838" : "#10142a", border: `2px solid ${s.on ? "rgba(255,195,90,0.7)" : "#262e52"}`, borderBottom: "0", boxShadow: s.on ? "0 0 40px rgba(255,160,40,0.45)" : "none" }}>
                <div style={{ display: "flex", width: s.w - 36, height: Math.round(s.h * 0.34), marginBottom: 14, borderRadius: 6, background: s.on ? "linear-gradient(180deg, #fff3c4 0%, #ffb019 70%, #ff7a3d 100%)" : "#1a2040", boxShadow: s.on ? "0 0 26px rgba(255,176,25,0.95)" : "none" }} />
                <div style={{ display: "flex", width: Math.round(s.w * 0.3), height: Math.round(s.h * 0.3), borderRadius: "5px 5px 0 0", background: s.on ? "#ff5a8a" : "#161b36" }} />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={`data:image/png;base64,${haechi[s.file].toString("base64")}`} width={s.w} height={s.h} alt="" />
            ),
          )}
        </div>

        {/* 노란 띠 */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 64, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, background: "#ffb019", color: "#1a1200", fontSize: 26, fontWeight: 800, letterSpacing: 0.5 }}>
          <div style={{ display: "flex" }}>예약은 0원</div>
          <div style={{ display: "flex" }}>★</div>
          <div style={{ display: "flex" }}>예약이 모이면 그날 밤만 연장 영업</div>
          <div style={{ display: "flex" }}>★</div>
          <div style={{ display: "flex" }}>서울 11개 골목</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Pretendard", data: bold, style: "normal", weight: 800 }, { name: "Pretendard", data: medium, style: "normal", weight: 500 }] },
  );
}
