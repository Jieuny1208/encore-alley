// 선 아이콘 모음 (직접 그린 것). 크기와 색은 글자 크기와 글자색을 따른다.
const P: Record<string, React.ReactNode> = {
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.200A6 6 0 0 0 12 3Z" /></>,
  flame: <path d="M12 3c.5 3-2.5 4.5-2.5 7.500a2.5 2.5 0 0 0 5 0c0-.8-.3-1.5-.7-2 2.2 1 3.7 3.2 3.7 5.700a5.5 5.5 0 0 1-11 0C6.5 9.5 10.5 7.5 12 3Z" />,
  ticket: <><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" /><path d="M14 6v12" strokeDasharray="2 2" /></>,
  store: <><path d="M4 10v9h16v-9" /><path d="M3 10l1.5-5h15l1.5 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /><path d="M10 19v-5h4v5" /></>,
  map: <><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" /><path d="M9 4v14M15 6v14" /></>,
  chart: <><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></>,
  share: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.2 10.9 7.6-3.800M8.2 13.100l7.6 3.8" /></>,
  check: <path d="m5 12.5 4.5 4.500L19 7.5" />,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  back: <path d="M19 12H5m5-5-5 5 5 5" />,
  home: <><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10" /></>,
  play: <path d="M7 5v14l12-7L7 5Z" />,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 5.200a3.2 3.2 0 0 1 0 5.600M17 14.500a6 6 0 0 1 4 5.5" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  bag: <><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V7a3 3 0 0 1 6 0v1" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.500V12l3 2" /></>,
};

export type IconName = keyof typeof P;

export function Icon({ name, className = "", size = "1.1em" }: { name: IconName | string; className?: string; size?: string | number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`inline-block shrink-0 align-[-0.15em] ${className}`}>
      {P[name]}
    </svg>
  );
}

/** 불 켜진 집: 안내 도우미 단추에 쓴다 (자체 제작). 어두운 바탕 위에 놓는다 */
export function LitHouse({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="14.5" r="9" fill="#ffb53a" opacity="0.22" />
      <path d="M3.5 11.5 12 4.5l8.5 7" fill="none" stroke="#ffd98a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="11.5" width="12" height="8.5" rx="1.3" fill="#ffb53a" />
      <rect x="10.3" y="14.8" width="3.4" height="5.2" rx="0.7" fill="#7a3a05" />
    </svg>
  );
}

/** 서비스 표지: 밤 골목에서 열리는 가게 문과 쏟아지는 불빛 (자체 제작). app/icon.svg 와 같은 그림이다 */
/** 챗봇 단추: 앱 아이콘과 같은 밤 색·불빛 색으로 그린 말풍선. 점 세 개로 「대화」임을 바로 알 수 있게 한다 */
export function ChatMark({ size = 56 }: { size?: number }) {
  return (
    <svg viewBox="0 0 56 56" width={size} height={size} aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="cbn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0a0d1c" /><stop offset="1" stopColor="#2a1250" /></linearGradient>
        <radialGradient id="cbg" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stopColor="#ffb019" stopOpacity="0.5" /><stop offset="1" stopColor="#ffb019" stopOpacity="0" /></radialGradient>
        <linearGradient id="cbd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.5" stopColor="#ffb019" /><stop offset="1" stopColor="#ff5a8a" /></linearGradient>
      </defs>
      <path d="M14 5h28a11 11 0 0 1 11 11v15a11 11 0 0 1-11 11h-3l1.5 9.5L28 42H14A11 11 0 0 1 3 31V16A11 11 0 0 1 14 5Z" fill="url(#cbn)" stroke="#ffb019" strokeOpacity="0.9" strokeWidth="2" />
      <path d="M14 5h28a11 11 0 0 1 11 11v15a11 11 0 0 1-11 11h-3l1.5 9.5L28 42H14A11 11 0 0 1 3 31V16A11 11 0 0 1 14 5Z" fill="url(#cbg)" />
      <g fill="url(#cbd)"><circle cx="17" cy="23.5" r="4" /><circle cx="28" cy="23.5" r="4" /><circle cx="39" cy="23.5" r="4" /></g>
    </svg>
  );
}

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="shrink-0">
      <defs>
      <linearGradient id="mkn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0a0d1c" /><stop offset="1" stopColor="#2a1250" /></linearGradient>
      <linearGradient id="mkd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.55" stopColor="#ffb019" /><stop offset="1" stopColor="#ff5a3d" /></linearGradient>
      <radialGradient id="mkg" cx="0.55" cy="0.5" r="0.55"><stop offset="0" stopColor="#ffb019" stopOpacity="0.55" /><stop offset="1" stopColor="#ffb019" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#mkn)" />
      <rect width="32" height="32" rx="8" fill="url(#mkg)" />
      <path d="M12.5 25 22 25 30 31 7 31Z" fill="#ffb019" opacity="0.38" />
      <rect x="12.5" y="5" width="9.5" height="20" rx="1.2" fill="url(#mkd)" />
      <path d="M12.5 5 6.5 8.2V28.2L12.5 25Z" fill="#ff5a8a" />
      <circle cx="8.4" cy="17.6" r="1" fill="#2a1250" />
      <path d="M26 4.2 26.9 6.6 29.3 7.5 26.9 8.4 26 10.8 25.1 8.4 22.7 7.5 25.1 6.6Z" fill="#fff3c4" />
    </svg>
  );
}
