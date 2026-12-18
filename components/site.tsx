"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useRole } from "@/lib/client";
import { Icon, Mark } from "./icons";
import { TextSize } from "./textsize";
import { ThemeToggle } from "./theme";

const MINE = {
  audience: { href: "/audience", t: "예약", icon: "ticket" },
  owner: { href: "/owner", t: "내 가게", icon: "store" },
};
const REST = [
  { href: "/map", t: "골목 지도", icon: "map" },
  { href: "/gu", t: "자치구", icon: "chart" },
  { href: "/demo", t: "체험", icon: "play" },
];
const MY = { href: "/my", t: "내 예약", icon: "check" };
const NAV = [{ href: "/audience", t: "관객 예약", icon: "ticket" }, MY, { href: "/owner", t: "사장님", icon: "store" }, ...REST];
// 역할을 골랐으면 그 역할의 메뉴만 보여 준다. 손님에게는 「내 예약」을 예약 바로 옆에 둔다
const navFor = (role: "audience" | "owner" | null) => (role === "audience" ? [MINE.audience, MY, ...REST] : role ? [MINE[role], ...REST] : NAV);
// 휴대폰 아래 메뉴는 다섯 칸이라, 손님에게는 구청용 화면(자치구)을 빼고 체험을 남긴다
const tabsFor = (role: "audience" | "owner" | null) => (role === "owner" ? navFor(role) : [MINE.audience, MY, REST[0], REST[2]]);
// 머리글에만 나오는 안내 메뉴
const INFO = [
  { href: "/about", t: "서비스 소개" },
  { href: "/business", t: "사업 모델" },
  { href: "/policy", t: "정책 연계" },
  { href: "/inquiry", t: "문의" },
];

export function SiteHeader({ night = false }: { night?: boolean }) {
  const path = usePathname();
  // 첫 화면의 밤 골목 위에 있는 동안에는 헤더도 밤 색으로 맞춘다
  const [over, setOver] = useState(night);
  useEffect(() => {
    if (!night) return;
    const check = () => {
      const hero = document.querySelector(".night-hero");
      setOver(!!hero && hero.getBoundingClientRect().bottom > 56);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => { window.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  }, [night]);
  const [role, choose] = useRole();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(false); // 역할 바꾸기 메뉴
  const items = [INFO[0], ...navFor(role), INFO[1], INFO[2]];
  return (
    <header className={`sticky top-0 z-30 border-b border-line/70 bg-white/80 backdrop-blur-md transition-colors duration-300 ${night && over ? "night-scope" : ""}`}>
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5" onClick={() => setOpen(false)}>
          <Mark />
          <span className="min-w-0 truncate text-[1.0625rem] font-extrabold tracking-tight">앙코르 골목</span>
        </Link>
        <nav aria-label="주 메뉴" className="hidden items-center lg:flex">
          {items.map((n) => {
            const on = path === n.href;
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${on ? "bg-panel2 text-glow2" : "text-dim hover:text-ink"}`}>
                {n.t}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* 좁은 휴대폰에서는 덜 급한 단추부터 메뉴 안으로 옮겨, 로고 글자와 겹치지 않게 한다 (globals.css) */}
          <span className="hdr-theme"><ThemeToggle /></span>
          <span className="hdr-text"><TextSize /></span>
          {role ? (
            <div className="relative">
              {/* 누르면 그 자리에서 관객 / 사장님을 고른다 */}
              <button type="button" aria-haspopup="menu" aria-expanded={pick} aria-label={`지금 ${role === "owner" ? "사장님" : "관객"} 화면 · 역할 바꾸기`} onClick={() => { setPick(!pick); setOpen(false); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 text-xs font-medium">
                <Icon name={role === "owner" ? "store" : "ticket"} className="text-glow2" />
                <span className="hdr-role-label whitespace-nowrap">{role === "owner" ? "사장님" : "관객"}</span> <span className="hidden text-dim sm:inline">· 바꾸기</span>
                <span aria-hidden="true" className="hidden text-dim sm:inline">▾</span>
              </button>
              {pick && (
                <>
                  <button type="button" aria-label="역할 고르기 닫기" onClick={() => setPick(false)} className="fixed inset-0 z-30 cursor-default" />
                  <ul role="menu" aria-label="역할 바꾸기" className="absolute right-0 top-full z-40 mt-2 w-60 rounded-2xl border border-line bg-panel p-1.5 shadow-[0_14px_40px_rgba(10,14,30,0.25)]">
                    {([["audience", "ticket", "관객으로 보기", "공연 뒤에 갈 가게 예약", "/audience"], ["owner", "store", "사장님으로 보기", "내 가게 조건·예약 확인", "/owner"]] as const).map(([r, icon, t, d, href]) => (
                      <li key={r} role="none">
                        <Link role="menuitem" href={href} aria-current={role === r ? "true" : undefined} onClick={() => { choose(r); setPick(false); }} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 ${role === r ? "bg-panel2" : "hover:bg-panel2"}`}>
                          <Icon name={icon} size={20} className="shrink-0 text-glow2" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-ink">{t}</span>
                            <span className="block text-xs text-dim">{d}</span>
                          </span>
                          {role === r && <span className="shrink-0 text-xs font-bold text-glow2">지금</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <Link href="/#start" className="hidden rounded-lg bg-ink px-3.5 py-2 text-sm font-bold text-white hover:bg-[#232c4d] sm:inline-block">시작하기</Link>
          )}
          <button type="button" aria-label={open ? "메뉴 닫기" : "메뉴 열기"} aria-expanded={open} onClick={() => { setOpen(!open); setPick(false); }} className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-panel text-ink lg:hidden">
            {open ? <Icon name="close" size={20} /> : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            )}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="전체 메뉴" className="border-t border-line/70 bg-white lg:hidden">
          <ul className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-1 px-4 py-3 sm:px-6">
            {items.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium ${path === n.href ? "bg-panel2 text-glow2" : "text-ink hover:bg-panel2"}`}>{n.t}</Link>
              </li>
            ))}
            <li><Link href="/join" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-panel2">골목 참여 신청</Link></li>
            <li><Link href="/sources" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-panel2">데이터 출처</Link></li>
            <li className="menu-prefs col-span-2 min-h-11 items-center gap-2 border-t border-line/70 px-3 pt-3 text-sm text-dim">
              화면 설정
              <span className="menu-theme"><ThemeToggle /></span>
              <span className="menu-text"><TextSize /></span>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

/** 휴대폰 하단 메뉴 */
export function TabBar() {
  const path = usePathname();
  const [role] = useRole();
  const tabs = [{ href: "/", t: "홈", icon: "home" }, ...tabsFor(role)].slice(0, 5);
  return (
    <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((n) => {
          const on = path === n.href;
          return (
            <li key={n.href}>
              <Link href={n.href} aria-current={on ? "page" : undefined} className={`flex h-14 flex-col items-center justify-center gap-0.5 text-xs ${on ? "font-bold text-glow2" : "text-dim"}`}>
                <Icon name={n.icon} size={20} />
                {n.t}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="night-band mt-16 pb-16 md:pb-0">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Mark size={24} />
            <span className="font-extrabold">앙코르 골목</span>
          </div>
          <p className="mt-3 max-w-sm leading-6 text-white/60">공연 끝난 밤, 관객 예약과 점주 약정이 맞으면 닫힌 골목에 불이 켜지는 서비스.</p>
          <p className="mt-3 text-xs leading-5 text-white/60">시연용 가상 일정으로 동작합니다. 가게는 공개 영업시간 조사에서 읽은 실제 가게이며 모두 제휴 전입니다. 예약은 가게에 전달되지 않고, 결제는 모두 모의 결제입니다.</p>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">서비스</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {NAV.map((n) => (
              <li key={n.href}><Link href={n.href} className="text-white/85 hover:text-[#ffd98a]">{n.t}</Link></li>
            ))}
            <li><Link href="/about" className="text-white/85 hover:text-[#ffd98a]">서비스 소개</Link></li>
            <li><Link href="/business" className="text-white/85 hover:text-[#ffd98a]">사업 모델</Link></li>
            <li><Link href="/policy" className="text-white/85 hover:text-[#ffd98a]">정책 연계</Link></li>
            <li><Link href="/join" className="text-white/85 hover:text-[#ffd98a]">골목 참여 신청</Link></li>
            <li><Link href="/sources" className="text-white/85 hover:text-[#ffd98a]">데이터 출처</Link></li>
            <li><Link href="/inquiry" className="text-white/85 hover:text-[#ffd98a]">문의</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-white/60">만든 팀</h2>
          <p className="mt-3 font-bold">해치 24시</p>
          <p className="mt-1 leading-6 text-white/60">2026 서울 야간경제 활성화 해커톤<br />01 골목 연결</p>
          <p className="mt-3 text-xs leading-5 text-white/60">데이터: 서울 열린데이터광장</p>
          <p className="mt-1 text-xs leading-5 text-white/60">캐릭터 「해치」 ⓒ 서울특별시 · 공공누리 제4유형, 원본 그대로 사용</p>
          <p className="mt-3 text-xs"><Link href="/admin" className="text-white/60 underline underline-offset-2 hover:text-[#ffd98a]">관리자 페이지 (팀원 전용 · 암호 필요)</Link></p>
        </div>
      </div>
    </footer>
  );
}
