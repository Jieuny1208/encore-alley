import type { MetadataRoute } from "next";

// 휴대폰에서 「홈 화면에 추가」로 앱처럼 열 수 있게 한다
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "앙코르 골목",
    short_name: "앙코르 골목",
    description: "공연 끝난 밤, 관객 예약과 점주 약정이 맞으면 닫힌 골목에 불이 켜지는 서비스",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6fb",
    theme_color: "#f5f6fb",
    lang: "ko",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
