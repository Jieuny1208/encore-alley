import { Landing } from "@/components/landing";

// 홈: 첫 화면과 시작 안내만 둔다. 서비스 소개·작동 방식·사업 모델·정책 연계는 각자의 페이지에 있다
export default function Home() {
  return <Landing view="home" />;
}
