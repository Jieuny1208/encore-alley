import { breakEvenTeams, CARD, type Reservation, type Shop, type State } from "./engine";
import { REAL_SHOPS } from "./realShops";

// 일정은 시연용 가상 일정이다. 가게는 실제 가게(공개 영업시간 조사에서 읽은 곳)지만 모두 제휴 전이고,
// 약정·예약·앙코르 세트는 시연용 가정이다. 가게의 실제 메뉴는 realMenus.ts(지도 서비스 공개 정보)에서 가져온다.
const ev = (venue: string, title: string, endsAt: string, alley: string, openHours: string) => ({
  venue, title, endsAt, alley, openHours, deadline: "공연 전날 18:00", note: "시연용 가상 일정 · 실제 공연장·가게(제휴 전)",
});

export const EVENT = ev("세종문화회관 대극장", "금요일 저녁 공연", "22:00", "새문안로5길", "22:00 ~ 24:00");

export const DEFAULT_ALLEY = "gwanghwamun";

export type Stage = "live" | "pilot" | "next" | "compare";
export const STAGE: Record<Stage, string> = { live: "시범 골목", pilot: "시범 예정", next: "확대 후보", compare: "비교 골목" };

type AlleyInfo = {
  name: string; district: string; area: string; lat: number; lng: number; stage: Stage; event: typeof EVENT;
  /** 이 골목을 고른 이유. 수치는 출처를 확인한 것만 쓴다. */
  why: string;
  /** 22시 전에 닫는 외식업 비율 (팀 공개 영업시간 조사). n 은 영업시간이 공개된 곳 수, at 은 조사일, roads 는 조사한 도로명. */
  close: { rate: number; n: number; at: string; roads: string } | null;
  /** 운영 계획 (기획안의 단계별 계획) */
  plan: string;
};

/** 골목 목록. 광화문은 시범 골목, 나머지는 시범 예정·확대 후보·비교 골목이며 일정과 점포는 모두 가상이다. */
/** lat·lng 는 지도에 찍는 골목 중심의 대략 위치다. */
export const ALLEYS: Record<string, AlleyInfo> = {
  gwanghwamun: {
    name: "새문안로5길", district: "광화문", area: "광화문·덕수궁", lat: 37.5718, lng: 126.974, stage: "live", event: EVENT,
    why: "세종문화회관 대극장(3,022석) 바로 뒤 골목입니다. 공연은 22시에 끝나는데 가게 넷 중 셋이 그 전에 문을 닫습니다.",
    close: { rate: 74, n: 90, at: "2026.12.4.", roads: "새문안로5길" }, plan: "2027년 1~2월 12곳 수기 운영 → 6월 4주 본 시범(금·토 8회)",
  },
  insadong: {
    name: "인사동길", district: "인사동", area: "인사동", lat: 37.5741, lng: 126.9856, stage: "pilot", event: ev("인사아트홀", "토요일 저녁 공연", "21:30", "인사동길", "21:30 ~ 23:30"),
    why: "외식업 다섯 곳 중 넷이 22시 전에 닫습니다. 금·토 22시에도 이 일대(종로1·2·3·4가동)에는 약 2.1만 명이 머뭅니다(생활인구, 2026.6.).",
    close: { rate: 80, n: 225, at: "2026.12.4.", roads: "인사동길 일대" }, plan: "광화문과 함께 2027년 6월 본 시범",
  },
  ddp: {
    name: "DDP 배후 골목", district: "동대문", area: "DDP(동대문디자인플라자)", lat: 37.566, lng: 127.0095, stage: "next", event: ev("DDP", "야간 전시·행사", "22:00", "DDP 배후 골목", "22:00 ~ 24:00"),
    why: "야간 전시와 행사가 늦게까지 이어지는 행사장 뒤 골목입니다. 도로마다 차이가 커서(장충단로13길 79%, 을지로43길 13%) 일찍 닫는 쪽 도로부터 시작합니다.",
    close: { rate: 61, n: 59, at: "2026.12.18.", roads: "장충단로13길·을지로43길·을지로45길" }, plan: "2028년 확대 대상 · 장충단로13길부터 점주 안내",
  },
  seongsu: {
    name: "성수 연무장길", district: "성수", area: "성수카페거리", lat: 37.5429, lng: 127.056, stage: "next", event: ev("에스팩토리", "금요일 저녁 공연·전시", "21:30", "성수 연무장길", "21:30 ~ 23:30"),
    why: "팝업과 전시가 몰리는 골목입니다. 낮과 저녁에는 붐비지만 외식업 열 곳 중 일곱 곳이 22시 전에 닫아, 팝업이 끝난 뒤 머물 가게가 부족합니다.",
    close: { rate: 70, n: 82, at: "2026.12.18.", roads: "연무장길" }, plan: "2028년 확대 대상 · 팝업 주최자 등록과 함께 시작",
  },
  kondae: {
    name: "건대 맛의 거리", district: "건대입구", area: "건대입구역", lat: 37.5415, lng: 127.068, stage: "compare", event: ev("건국대학교 새천년관", "토요일 저녁 공연", "22:00", "건대 맛의 거리", "22:00 ~ 24:00"),
    why: "이미 늦게까지 여는 먹자골목입니다. 일찍 닫는 골목과 견주어 효과를 재는 비교 골목으로 둡니다.",
    close: { rate: 14, n: 81, at: "2026.12.4.", roads: "건대 맛의 거리" }, plan: "확대 대상 아님 · 시범 효과를 재는 비교 기준",
  },
  jamsil: {
    name: "잠실새내 골목", district: "잠실", area: "잠실종합운동장", lat: 37.5111, lng: 127.085, stage: "compare", event: ev("잠실종합운동장", "저녁 경기·콘서트", "22:00", "잠실새내 골목", "22:00 ~ 24:00"),
    why: "경기와 콘서트가 끝나면 관객이 한꺼번에 쏟아져 나오는 곳입니다. 조사해 보니 이미 늦게까지 여는 골목이어서 확대 후보에서 빼고 비교 골목으로 돌렸습니다.",
    close: { rate: 27, n: 201, at: "2026.12.18.", roads: "백제고분로7길·올림픽로10길" }, plan: "확대 대상 아님 · 조사 결과에 따라 비교 골목으로 변경",
  },
  yeouido: {
    name: "여의나루 골목", district: "여의도", area: "여의도한강공원", lat: 37.527, lng: 126.933, stage: "next", event: ev("여의도한강공원", "야간 축제", "21:30", "여의나루 골목", "21:30 ~ 23:30"),
    why: "한강 야간 축제가 열리는 날에만 사람이 몰립니다. 평소에는 직장인 점심·저녁 상권이라 조사한 골목 가운데 가장 일찍 닫습니다.",
    close: { rate: 85, n: 122, at: "2026.12.18.", roads: "여의나루로" }, plan: "2028년 확대 대상 · 축제 날짜에 맞춰 여는 날 지정",
  },
  daehakro: {
    name: "대학로 소극장 골목", district: "대학로", area: "혜화역", lat: 37.5822, lng: 127.0019, stage: "next", event: ev("아르코예술극장", "저녁 연극·무용 공연", "21:30", "대학로 소극장 골목", "21:30 ~ 23:30"),
    why: "소극장이 모여 있어 소규모 공연이 거의 매일 끝나는 골목입니다. 외식업의 절반 가까이가 22시 전에 닫습니다. 조사한 가게 수가 적어 추가 조사가 필요합니다.",
    close: { rate: 45, n: 29, at: "2026.12.18.", roads: "대학로10길·대학로12길" }, plan: "2028년 확대 대상 · 소극장 주최자 등록과 함께 시작",
  },
  ikseon: {
    name: "익선동 한옥 골목", district: "익선동", area: "익선동", lat: 37.5743, lng: 126.9896, stage: "next", event: ev("서울돈화문국악당", "저녁 국악 공연", "21:00", "익선동 한옥 골목", "21:00 ~ 23:00"),
    why: "한옥을 고친 가게에서 팝업과 소규모 전시가 자주 열리는 골목입니다. 외식업 열 곳 중 일곱 곳이 22시 전에 닫습니다.",
    close: { rate: 69, n: 42, at: "2026.12.18.", roads: "수표로28길·돈화문로11다길" }, plan: "2028년 확대 대상 · 인사동 시범 뒤 이웃 골목으로 확대",
  },
  hannam: {
    name: "한남동 골목", district: "한남동", area: "이태원 관광특구", lat: 37.5375, lng: 127.001, stage: "next", event: ev("블루스퀘어", "저녁 뮤지컬·콘서트", "22:00", "한남동 골목", "22:00 ~ 24:00"),
    why: "공연장과 갤러리, 브랜드 팝업이 모인 골목입니다. 외식업의 절반 가까이가 22시 전에 닫습니다. 실시간 인구는 가까운 이태원 관광특구 값을 씁니다.",
    close: { rate: 48, n: 40, at: "2026.12.18.", roads: "이태원로54길·이태원로42길" }, plan: "2028년 확대 대상 · 팝업 주최자 등록과 함께 시작",
  },
  seochon: {
    name: "서촌 자하문로 골목", district: "서촌", area: "서촌", lat: 37.5796, lng: 126.9712, stage: "next", event: ev("대림미술관", "저녁 전시·행사", "21:00", "서촌 자하문로 골목", "21:00 ~ 23:00"),
    why: "작은 갤러리와 공방 전시가 이어지는 골목입니다. 외식업 셋 중 둘이 22시 전에 닫습니다.",
    close: { rate: 65, n: 40, at: "2026.12.18.", roads: "자하문로7길·자하문로9길" }, plan: "2028년 확대 대상 · 광화문 시범 뒤 이웃 골목으로 확대",
  },
};

export const alleyId = (v: string | null | undefined) => (v && ALLEYS[v] ? v : DEFAULT_ALLEY);
export const eventOf = (alley?: string) => ALLEYS[alleyId(alley)].event;

/**
 * 저장돼 있던 옛 상태를 지금의 가게 목록에 맞춘다. 가상 점포였던 자리는 같은 자리의 실제 가게로 바꾸고,
 * 빠진 가게는 덧붙인다. 약정·좌석·혜택과 예약은 건드리지 않는다
 */
export function withAllShops(s0: State): State {
  const seed = makeState("start", s0.alley).shops;
  // 예전 기본 메뉴 가격(한식 38,000원 · 카페 24,000원)으로 저장된 가게는 지금 기본 가격으로 맞춘다
  const stale = (v: Shop) => OLD_PRICE[v.kind] === v.menuPrice && seed.some((x) => x.id === v.id && x.kind === v.kind && x.menuPrice !== v.menuPrice);
  const s = s0.shops.some(stale) ? { ...s0, shops: s0.shops.map((v) => (stale(v) ? { ...v, menuPrice: seed.find((x) => x.id === v.id)!.menuPrice, menu: v.menu === "디저트 2인 세트" ? "디저트·음료 2인 세트" : v.menu } : v)) } : s0;
  if (s.shops.length >= seed.length && s.shops.every((v) => v.addr || !seed.some((x) => x.id === v.id))) return s;
  const shops = s.shops.map((v) => {
    const r = seed.find((x) => x.id === v.id);
    return !r || v.addr ? v : { ...v, name: r.name, kind: r.kind, cat: r.cat, addr: r.addr, closes: r.closes, menu: r.menu, menuPrice: r.menuPrice };
  });
  return { ...s, shops: [...shops, ...seed.filter((v) => !s.shops.some((x) => x.id === v.id))] };
}

export type Preset = "start" | "almost" | "empty";
const OLD_PRICE: Record<string, number> = { 한식: 38000, 카페: 24000 };

// 업종별로 받을 수 있는 팀 수와 앙코르 메뉴(예약 손님용 세트) 예시. 가게는 실제 가게지만 이 값은 시연용 가정이다
const KIND: Record<string, [seats: number, menu: string, price: number]> = {
  한식: [6, "앙코르 2인 한 상", 40000], 주점: [8, "안주 한 상과 2잔", 52000], 카페: [5, "디저트·음료 2인 세트", 26000], 분식: [6, "분식 2인 세트", 26000],
  치킨: [8, "치킨 한 마리 세트", 36000], 일식: [5, "일식 2인 세트", 48000], 양식: [6, "양식 2인 세트", 46000], 중식: [6, "중식 2인 세트", 34000],
};
// 시연용 약정 조건(가정). 실제 가게가 약속한 조건이 아니다. 앞쪽 몇 곳은 문턱을 낮게 두고,
// 뒤쪽은 「5곳 이상 함께 열면」처럼 높게 둬서 예약이 더 모이면 뒤따라 켜지게 한다
const HEAD_MAIN = [[2, 2], [2, 2], [3, 1], [3, 2], [4, 1], [0, 0], [0, 0], [0, 0]];
const HEAD_OTHER = [[2, 2], [2, 1], [3, 1], [3, 2], [0, 0], [0, 0]];
const TAIL = [[5, 2], [6, 1], [7, 2], [8, 2]];
// 골목 이름과 순번으로 만든 고정 난수(0~99). 같은 골목은 언제나 같은 값이 나온다
const hash = (alley: string, i: number): number => {
  let h = 2166136261;
  for (const ch of `${alley}:${i}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 9973) % 100;
};
// 골목마다 뒤쪽 가게의 약정 참여율을 다르게 둔다(35~65%, 시연용 가정). 광화문은 예전 그대로 한 곳 걸러 한 곳
const joinRate = (alley: string) => 35 + (hash(alley, 999) % 31);
const pledgeAt = (i: number, alley: string): number[] => {
  const main = alley === DEFAULT_ALLEY;
  const head = main ? HEAD_MAIN : HEAD_OTHER;
  if (i < head.length) return head[i];
  const k = i - head.length;
  if (main) return k % 2 === 0 ? TAIL[(k / 2) % TAIL.length] : [0, 0];
  return hash(alley, i) < joinRate(alley) ? TAIL[k % TAIL.length] : [0, 0];
};
/** 골목의 실제 가게 목록(공개 영업시간 조사에서 읽은 상호·업종·주소·영업 종료 시각)에 시연용 조건을 붙인다 */
const realShops = (alley: string): Shop[] =>
  REAL_SHOPS[alley].map(([name, kind, cat, addr, closes], i) => {
    const [seats, menu, menuPrice] = KIND[kind] ?? KIND["한식"];
    const [n, x0] = pledgeAt(i, alley);
    // 예약 팀 수 문턱은 이 가게 메뉴 가격으로 본 손익분기보다 낮게 두지 않는다(기본 약정이 적자로 보이지 않게)
    const x = Math.min(seats, Math.max(x0, breakEvenTeams({ ...CARD, ticket: menuPrice })));
    return { id: alley === DEFAULT_ALLEY ? "s" + (i + 1) : `${alley}-${i + 1}`, name, kind, cat, addr, closes, seats, menu, menuPrice, pledge: n ? { n, x } : null, pickup: false };
  });
const base = (): Shop[] => realShops(DEFAULT_ALLEY);
const others = (alley: string): Shop[] => realShops(alley);

const seedRes = (i: number, shopId: string, party = 2): Reservation => ({
  id: "seed" + i, shopId, cid: "seed", nick: "관객 " + i, party, status: "held",
  at: 0, lit: 0, checkedIn: false, noShow: false, bill: null, paid: false, movedFrom: null,
});

/** 가게별로 정한 수만큼 씨앗 예약을 만든다 */
const seeds = (plan: [shopId: string, count: number][]): Reservation[] => {
  const out: Reservation[] = [];
  for (const [shopId, count] of plan) for (let k = 0; k < count; k++) out.push(seedRes(out.length + 1, shopId));
  return out;
};

export function makeState(preset: Preset = "start", alleyIn?: string): State {
  const alley = alleyId(alleyIn);
  if (alley !== DEFAULT_ALLEY) {
    let list = others(alley);
    const id = (n: number) => `${alley}-${n}`;
    let r: Reservation[] = [];
    const x = (n: number) => list[n - 1].pledge?.x ?? 0;
    if (preset === "start") r = seeds([[id(1), x(1) - 1], [id(2), x(2) - 1], [id(3), x(3)]]); // 확정까지 2팀
    else if (preset === "almost") r = seeds([[id(1), x(1)], [id(2), x(2) - 1], [id(3), x(3)]]); // 확정까지 1팀
    else list = list.map((v, i) => (i < 2 ? v : { ...v, pledge: null }));
    if (preset !== "empty") {
      // 이미 문턱을 넘긴 가게에는 예약이 몇 팀 더 들어와 있다. 문턱을 넘긴 가게에만 더하므로 확정 묶음 계산은 그대로다.
      // 골목마다 건수와 인원이 달라, 자치구 비교표가 골목별로 다른 값을 보인다 (시연용 가정)
      const extra = (n: number, salt: number) => Math.min(Math.max(0, list[n - 1].seats - x(n)), hash(alley, salt) % 4);
      const more: [string, number][] = [[id(3), extra(3, 31)]];
      if (preset === "almost") more.push([id(1), extra(1, 11) % 3]);
      for (const [shopId, count] of more) for (let k = 0; k < count; k++) r.push(seedRes(r.length + 1, shopId));
      r = r.map((v, k) => ({ ...v, party: 2 + (hash(alley, 500 + k) % 3) }));
    }
    return { alley, phase: "open", instant: true, shops: list, reservations: r, confirmedShopIds: [], seq: 100, updatedAt: 0 };
  }
  let shops = base();
  const x = (n: number) => shops[n - 1].pledge?.x ?? 0;
  let res: Reservation[] = [];
  if (preset === "start") {
    // 확정까지 3팀: 첫 가게 1팀 + 둘째 가게 2팀이 더 필요
    res = seeds([["s1", x(1) - 1], ["s2", x(2) - 2], ["s3", x(3)]]);
  } else if (preset === "almost") {
    // 확정까지 1팀: 둘째 가게에 1건이 들어오면 세 곳이 한꺼번에 켜진다
    res = seeds([["s1", x(1)], ["s2", x(2) - 1], ["s3", x(3)]]);
  } else {
    // 예약 열림 직후: 대표 점포 2곳만 약정
    shops = shops.map((s) => (s.id === "s1" || s.id === "s2" ? s : { ...s, pledge: null }));
  }
  return { alley, phase: "open", instant: true, shops, reservations: res, confirmedShopIds: [], seq: 100, updatedAt: 0 };
}
