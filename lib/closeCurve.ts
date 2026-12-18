/**
 * 시각별로 문을 닫은 가게 비율(%). 팀이 2026.12.18.에 지도 서비스에 공개된 영업시간을 읽어 만든 값이다.
 * 18:00부터 다음 날 06:00까지 30분 간격이고, 영업시간이 공개된 가게만 센다(n).
 * 22:00 값은 lib/seed 의 "22시 전에 닫는 비율"과 같은 규칙(마감 시각이 그 시각 이전)이다.
 */
export const CURVE_FROM = 18 * 60;
export const CURVE_STEP = 30;
export const CURVE_AT = "2026.12.18.";
export const CLOSE_CURVE: Record<string, { n: number; pct: number[] }> = {"gwanghwamun": {"n": 91, "pct": [24, 24, 26, 31, 46, 49, 58, 59, 74, 76, 82, 85, 89, 89, 90, 91, 98, 98, 100, 100, 100, 100, 100, 100, 100]}, "seongsu": {"n": 82, "pct": [5, 5, 5, 7, 20, 21, 40, 46, 70, 73, 80, 82, 91, 91, 99, 99, 100, 100, 100, 100, 100, 100, 100, 100, 100]}, "ddp": {"n": 59, "pct": [0, 0, 2, 3, 5, 8, 24, 56, 61, 64, 71, 75, 81, 81, 83, 85, 86, 88, 88, 90, 92, 97, 98, 98, 98]}, "daehakro": {"n": 29, "pct": [0, 3, 3, 3, 17, 21, 34, 34, 45, 55, 76, 79, 90, 90, 93, 93, 97, 97, 97, 97, 97, 97, 100, 100, 100]}};

/** 서울 시각(분). 새벽 6시 전은 전날 밤으로 본다(24시를 넘긴 값) */
export function seoulMinutes(d: Date) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).split(":").map(Number);
  const t = (h % 24) * 60 + m;
  return t < 6 * 60 ? t + 1440 : t;
}

/** 그 시각까지 문을 닫은 비율. 자료가 없는 골목이나 저녁 8시 전에는 null */
export function closedAt(alley: string, t: number) {
  const c = CLOSE_CURVE[alley];
  if (!c || t < 20 * 60) return null;
  const i = Math.min(c.pct.length - 1, Math.floor((t - CURVE_FROM) / CURVE_STEP));
  return { pct: c.pct[i], n: c.n };
}
