import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// 링크를 공유했을 때 보이는 미리보기 그림. 첫 화면 배너(밤 골목 + 네온 제목 + 노란 띠)와 같은 모습으로 그린다.
export const alt = "앙코르 골목 — 밤 10시, 불 꺼진 골목. 예약 하나로 골목을 깨웁니다.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 가게 창문: 켜진 창과 꺼진 창이 섞여 있다가 오른쪽으로 갈수록 켜진다
const SHOPS = [
  { w: 118, h: 150, on: false }, { w: 96, h: 118, on: false }, { w: 132, h: 172, on: true }, { w: 104, h: 128, on: false },
  { w: 124, h: 160, on: true }, { w: 98, h: 122, on: true }, { w: 136, h: 180, on: true }, { w: 108, h: 136, on: true }, { w: 120, h: 156, on: true },
];
const STARS = [[70, 60, 3], [210, 120, 2], [360, 48, 2], [520, 96, 3], [700, 54, 2], [860, 110, 2], [1010, 60, 3], [1130, 130, 2], [940, 36, 2], [150, 190, 2]];

export default async function Image() {
  const [bold, medium, icon] = await Promise.all([
    readFile(join(process.cwd(), "assets/Pretendard-ExtraBold.otf")),
    readFile(join(process.cwd(), "assets/Pretendard-Medium.otf")),
    readFile(join(process.cwd(), "app/icon.svg")),
  ]);
  const mark = `data:image/svg+xml;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", position: "relative", background: "linear-gradient(160deg, #05070d 0%, #0b0f1e 45%, #2a1250 100%)", fontFamily: "Pretendard", color: "#eef1fa" }}>
        {/* 밤하늘과 골목 불빛 */}
        <div style={{ position: "absolute", left: 560, top: 250, width: 760, height: 520, display: "flex", background: "radial-gradient(circle, rgba(255,176,25,0.34) 0%, rgba(255,90,60,0.12) 30%, rgba(255,90,60,0) 54%)" }} />
        {STARS.map(([x, y, r], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: r * 2, height: r * 2, borderRadius: 99, background: "#fff3c4", opacity: 0.75, display: "flex" }} />
        ))}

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
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 14 }}>
          {SHOPS.map((s, i) => (
            <div key={i} style={{ width: s.w, height: s.h, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", borderRadius: "10px 10px 0 0", background: s.on ? "#1d1838" : "#10142a", border: `2px solid ${s.on ? "rgba(255,195,90,0.7)" : "#262e52"}`, borderBottom: "0", boxShadow: s.on ? "0 0 40px rgba(255,160,40,0.45)" : "none" }}>
              <div style={{ display: "flex", width: s.w - 36, height: Math.round(s.h * 0.34), marginBottom: 14, borderRadius: 6, background: s.on ? "linear-gradient(180deg, #fff3c4 0%, #ffb019 70%, #ff7a3d 100%)" : "#1a2040", boxShadow: s.on ? "0 0 26px rgba(255,176,25,0.95)" : "none" }} />
              <div style={{ display: "flex", width: Math.round(s.w * 0.3), height: Math.round(s.h * 0.3), borderRadius: "5px 5px 0 0", background: s.on ? "#ff5a8a" : "#161b36" }} />
            </div>
          ))}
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
