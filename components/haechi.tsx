import Image from "next/image";
import { HAECHI_CREDIT, SHOW_HAECHI } from "@/lib/brand";

const POSE = {
  basic: { src: "/haechi/basic.png", w: 519, h: 575 },
  idea: { src: "/haechi/idea.png", w: 432, h: 705 },
};

/** 서울시 해치 캐릭터. 원본 그대로 쓰고 색·비율·선을 바꾸지 않는다(자르기·기울이기·효과 금지). */
export function Haechi({ pose = "basic", height = 160, className = "" }: { pose?: keyof typeof POSE; height?: number; className?: string }) {
  if (!SHOW_HAECHI) return null;
  const p = POSE[pose];
  return <Image src={p.src} alt="서울시 캐릭터 해치" width={Math.round((p.w / p.h) * height)} height={height} className={`h-auto select-none ${className}`} style={{ width: "auto", height }} />;
}

export function HaechiCredit({ className = "" }: { className?: string }) {
  if (!SHOW_HAECHI) return null;
  return <p className={`text-[0.6875rem] leading-5 text-dim ${className}`}>{HAECHI_CREDIT}</p>;
}
