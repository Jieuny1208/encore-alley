import Image from "next/image";
import { HAECHI_CREDIT, SHOW_HAECHI } from "@/lib/brand";

const POSE = {
  basic: { src: "/haechi/basic.png", w: 519, h: 575 },
  idea: { src: "/haechi/idea.png", w: 432, h: 705 },
  sit: { src: "/haechi/sit.png", w: 427, h: 518 },
};

/** 서울시 해치 캐릭터. 원본 그대로 쓰고 색·비율·선을 바꾸지 않는다(자르기·기울이기·효과 금지). */
export function Haechi({ pose = "basic", height = 160, className = "" }: { pose?: keyof typeof POSE; height?: number; className?: string }) {
  if (!SHOW_HAECHI) return null;
  const p = POSE[pose];
  return <Image src={p.src} alt="서울시 캐릭터 해치" loading="eager" width={Math.round((p.w / p.h) * height)} height={height} className={`h-auto select-none ${className}`} style={{ width: "auto", height }} />;
}

export function HaechiCredit({ className = "" }: { className?: string }) {
  if (!SHOW_HAECHI) return null;
  return <p className={`text-xs leading-5 text-dim ${className}`}>{HAECHI_CREDIT}</p>;
}

/**
 * 해치 안내: 해치 옆에 말풍선 카드를 나란히 둔다. 해치는 상자 없이 말풍선 꼬리 옆에 세운다.
 * 그림 위에 글자나 도형을 겹치지 않고, 그림 둘레에 여백을 둔다(변경금지 조건).
 * 해치를 끄면(SHOW_HAECHI=false) 말풍선 카드만 남는다.
 */
export function HaechiGuide({ pose = "idea", height = 132, title, children, className = "" }: { pose?: keyof typeof POSE; height?: number; title?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-end gap-3 sm:gap-5 ${className}`}>
      {SHOW_HAECHI && (
        <div className="hidden shrink-0 pb-2 sm:block">
          <Haechi pose={pose} height={height} />
        </div>
      )}
      <div className="relative min-w-0 flex-1 rounded-3xl border border-line/80 bg-panel p-5 shadow-[0_10px_40px_rgba(21,27,48,0.07)] sm:p-6">
        {SHOW_HAECHI && <span aria-hidden="true" className="absolute -left-[7px] bottom-9 hidden h-3.5 w-3.5 rotate-45 border-b border-l border-line/80 bg-panel sm:block" />}
        {title && (
          <div className="mb-2 flex items-center gap-2.5">
            {SHOW_HAECHI && <span className="haechi-stage inline-flex !rounded-2xl !p-1.5 sm:hidden"><Haechi pose={pose} height={52} /></span>}
            <div className="min-w-0 flex-1">{title}</div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
