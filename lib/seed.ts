import type { Reservation, Shop, State } from "./engine";

// 시연용 가상 일정과 가상 점포. 실제 공연이나 실제 가게가 아니다.
const ev = (venue: string, title: string, endsAt: string, alley: string, openHours: string) => ({
  venue, title, endsAt, alley, openHours, deadline: "공연 전날 18:00", note: "시연용 가상 일정 · 가상 점포",
});

export const EVENT = ev("세종문화회관 대극장", "금요일 저녁 공연", "22:00", "새문안로5길", "22:00 ~ 24:00");

export const DEFAULT_ALLEY = "gwanghwamun";

export type Stage = "live" | "pilot" | "next" | "compare";
export const STAGE: Record<Stage, string> = { live: "시범 골목", pilot: "시범 예정", next: "확대 후보", compare: "비교 골목" };

type AlleyInfo = {
  name: string; district: string; area: string; lat: number; lng: number; stage: Stage; event: typeof EVENT;
  /** 이 골목을 고른 이유. 수치는 출처를 확인한 것만 쓴다. */
  why: string;
  /** 22시 전에 닫는 외식업 비율 (팀 공개 영업시간 조사, 2026.12.4.). 조사하지 않은 골목은 null */
  close: { rate: number; n: number } | null;
  /** 운영 계획 (기획안의 단계별 계획) */
  plan: string;
};

/** 골목 목록. 광화문은 시범 골목, 나머지는 시범 예정·확대 후보·비교 골목이며 일정과 점포는 모두 가상이다. */
/** lat·lng 는 지도에 찍는 골목 중심의 대략 위치다. */
export const ALLEYS: Record<string, AlleyInfo> = {
  gwanghwamun: {
    name: "새문안로5길", district: "광화문", area: "광화문·덕수궁", lat: 37.5718, lng: 126.974, stage: "live", event: EVENT,
    why: "세종문화회관 대극장(3,022석) 바로 뒤 골목입니다. 공연은 22시에 끝나는데 가게 넷 중 셋이 그 전에 문을 닫습니다.",
    close: { rate: 74, n: 90 }, plan: "2027년 1~2월 12곳 수기 운영 → 6월 4주 본 시범(금·토 8회)",
  },
  insadong: {
    name: "인사동길", district: "인사동", area: "인사동", lat: 37.5741, lng: 126.9856, stage: "pilot", event: ev("인사동 일대 공연장", "토요일 저녁 국악 공연", "21:30", "인사동길", "21:30 ~ 23:30"),
    why: "조사한 네 골목 가운데 밤에 가장 일찍 닫는 곳입니다. 금·토 22시에도 이 일대(종로1·2·3·4가동)에는 약 2.1만 명이 머뭅니다(생활인구, 2026.6.).",
    close: { rate: 80, n: 225 }, plan: "광화문과 함께 2027년 6월 본 시범",
  },
  ddp: {
    name: "DDP 배후 골목", district: "동대문", area: "DDP(동대문디자인플라자)", lat: 37.566, lng: 127.0095, stage: "next", event: ev("DDP", "야간 전시·행사", "22:00", "DDP 배후 골목", "22:00 ~ 24:00"),
    why: "야간 전시와 행사가 늦게까지 이어지는 행사장 뒤 골목입니다. 행사가 끝나는 시각과 가게가 닫는 시각이 어긋나는지부터 조사합니다.",
    close: null, plan: "2028년 확대 대상 · 영업시간 조사 후 시작",
  },
  seongsu: {
    name: "성수 연무장길", district: "성수", area: "성수카페거리", lat: 37.5429, lng: 127.056, stage: "next", event: ev("성수 일대 공연장", "금요일 저녁 공연", "21:30", "성수 연무장길", "21:30 ~ 23:30"),
    why: "낮과 저녁에 사람이 몰리는 골목입니다. 공연·팝업이 끝난 뒤에도 머물 가게가 남는지 확인할 곳으로 골랐습니다.",
    close: null, plan: "2028년 확대 대상 · 영업시간 조사 후 시작",
  },
  kondae: {
    name: "건대 맛의 거리", district: "건대입구", area: "건대입구역", lat: 37.5415, lng: 127.068, stage: "compare", event: ev("건대 일대 공연장", "토요일 저녁 공연", "22:00", "건대 맛의 거리", "22:00 ~ 24:00"),
    why: "이미 늦게까지 여는 먹자골목입니다. 일찍 닫는 골목과 견주어 효과를 재는 비교 골목으로 둡니다.",
    close: { rate: 14, n: 81 }, plan: "확대 대상 아님 · 시범 효과를 재는 비교 기준",
  },
  jamsil: {
    name: "잠실새내 골목", district: "잠실", area: "잠실종합운동장", lat: 37.5111, lng: 127.085, stage: "next", event: ev("잠실종합운동장", "저녁 경기·콘서트", "22:00", "잠실새내 골목", "22:00 ~ 24:00"),
    why: "경기와 콘서트가 끝나면 관객이 한꺼번에 쏟아져 나오는 곳입니다. 끝나는 시각이 분명해 예약을 미리 모으기 좋습니다.",
    close: null, plan: "2028년 확대 대상 · 영업시간 조사 후 시작",
  },
  yeouido: {
    name: "여의나루 골목", district: "여의도", area: "여의도한강공원", lat: 37.527, lng: 126.933, stage: "next", event: ev("여의도한강공원", "야간 축제", "21:30", "여의나루 골목", "21:30 ~ 23:30"),
    why: "한강 야간 축제가 열리는 날에만 사람이 몰립니다. 행사 날짜에 맞춰 여는 날을 정하는 방식이 잘 맞는 곳입니다.",
    close: null, plan: "2028년 확대 대상 · 영업시간 조사 후 시작",
  },
};

export const alleyId = (v: string | null | undefined) => (v && ALLEYS[v] ? v : DEFAULT_ALLEY);
export const eventOf = (alley?: string) => ALLEYS[alleyId(alley)].event;

export type Preset = "start" | "almost" | "empty";

const shop = (id: string, name: string, kind: string, seats: number, menu: string, menuPrice: number, n = 0, x = 0): Shop => ({
  id, name, kind, seats, menu, menuPrice, pledge: n ? { n, x } : null, pickup: false,
});

const base = (): Shop[] => [
  shop("s1", "달빛국수", "한식", 6, "앙코르 잔치국수 2인 세트", 38000, 2, 2),
  shop("s2", "새문안 포차", "주점", 8, "커튼콜 안주 한 상", 52000, 2, 2),
  shop("s3", "광화문 솥밥", "한식", 5, "밤 솥밥 정식", 44000, 3, 1),
  shop("s4", "모퉁이 와인바", "주점", 4, "피날레 와인 페어링", 68000, 3, 2),
  shop("s5", "골목 다방", "카페", 6, "심야 디저트 플레이트", 24000, 4, 1),
  shop("s6", "야심 분식", "분식", 6, "공연 뒤 떡볶이 세트", 26000),
  shop("s7", "해치 치킨", "치킨", 8, "앙코르 반반 세트", 36000),
  shop("s8", "마지막 한 잔", "주점", 5, "막차 전 하이볼 세트", 40000),
];

// 확대 후보 골목의 가상 점포 6곳 (앞 4곳은 약정, 뒤 2곳은 약정 전)
const OTHER: Record<string, [string, string, number, string, number][]> = {
  insadong: [["인사 한정식", "한식", 6, "국악 뒤 한 상 2인", 56000], ["쌈지 막걸리", "주점", 8, "막걸리와 전 세트", 42000], ["북촌 찻집", "카페", 5, "심야 다과 세트", 22000], ["낙원 국밥", "한식", 6, "밤 국밥 2인", 24000], ["골동 와인", "주점", 4, "와인 페어링", 66000], ["종로 만두", "분식", 6, "야식 만두 세트", 21000]],
  ddp: [["동대문 닭한마리", "한식", 8, "닭한마리 2인", 34000], ["을지 골뱅이", "주점", 8, "골뱅이와 맥주 세트", 39000], ["밤샘 칼국수", "한식", 6, "칼국수 2인 세트", 22000], ["패션거리 포차", "주점", 6, "야간 안주 한 상", 48000], ["심야 베이커리", "카페", 5, "디저트 플레이트", 23000], ["장충 족발", "한식", 6, "족발 중 세트", 41000]],
  seongsu: [["연무장 화덕", "양식", 6, "화덕 피자 2인 세트", 46000], ["수제화 포차", "주점", 8, "커튼콜 안주 한 상", 50000], ["성수 로스터스", "카페", 6, "심야 디저트 세트", 24000], ["뚝섬 솥밥", "한식", 5, "밤 솥밥 정식", 44000], ["공장 맥주", "주점", 8, "수제 맥주 샘플러", 38000], ["서울숲 분식", "분식", 6, "떡볶이 세트", 25000]],
  kondae: [["양꼬치 한 판", "중식", 8, "양꼬치 2인 세트", 42000], ["건대 호프", "주점", 8, "치킨과 맥주 세트", 37000], ["자양 국수", "한식", 6, "잔치국수 2인", 20000], ["로데오 와인", "주점", 4, "와인 페어링", 64000], ["밤 타코", "양식", 5, "타코 플래터", 33000], ["호수 다방", "카페", 6, "디저트 플레이트", 22000]],
  jamsil: [["새내 삼겹", "한식", 8, "삼겹살 2인 세트", 44000], ["직관 호프", "주점", 10, "경기 뒤 치맥 세트", 36000], ["잠실 해장국", "한식", 6, "해장국 2인", 22000], ["석촌 이자카야", "주점", 5, "모둠 꼬치 세트", 52000], ["9회말 분식", "분식", 6, "떡볶이 세트", 24000], ["호수 카페", "카페", 6, "심야 디저트 세트", 23000]],
  yeouido: [["나루 국수", "한식", 6, "잔치국수 2인", 20000], ["한강 포차", "주점", 8, "야간 안주 한 상", 49000], ["여의 솥밥", "한식", 5, "밤 솥밥 정식", 44000], ["불꽃 치킨", "치킨", 8, "반반 세트", 36000], ["강변 와인", "주점", 4, "와인 페어링", 66000], ["샛강 다방", "카페", 6, "디저트 플레이트", 22000]],
};
const PLEDGE = [[2, 2], [2, 1], [3, 1], [3, 2]];
const others = (alley: string): Shop[] =>
  OTHER[alley].map(([name, kind, seats, menu, price], i) => shop(`${alley}-${i + 1}`, name, kind, seats, menu, price, PLEDGE[i]?.[0] ?? 0, PLEDGE[i]?.[1] ?? 0));

const seedRes = (i: number, shopId: string): Reservation => ({
  id: "seed" + i, shopId, cid: "seed", nick: "관객 " + i, party: 2, status: "held",
  at: 0, lit: 0, checkedIn: false, noShow: false, bill: null, paid: false, movedFrom: null,
});

export function makeState(preset: Preset = "start", alleyIn?: string): State {
  const alley = alleyId(alleyIn);
  if (alley !== DEFAULT_ALLEY) {
    let list = others(alley);
    const id = (n: number) => `${alley}-${n}`;
    let r: Reservation[] = [];
    if (preset === "start") r = [seedRes(1, id(1)), seedRes(2, id(3))]; // 확정까지 2팀
    else if (preset === "almost") r = [seedRes(1, id(1)), seedRes(2, id(1)), seedRes(3, id(3))]; // 확정까지 1팀
    else list = list.map((v, i) => (i < 2 ? v : { ...v, pledge: null }));
    return { alley, phase: "open", instant: true, shops: list, reservations: r, confirmedShopIds: [], seq: 100, updatedAt: 0 };
  }
  let shops = base();
  let res: Reservation[] = [];
  if (preset === "start") {
    // 확정까지 3팀: 달빛국수 1건 + 새문안 포차 2건이 더 필요
    res = [seedRes(1, "s1"), seedRes(2, "s3")];
  } else if (preset === "almost") {
    // 확정까지 1팀: 새문안 포차에 1건이 들어오면 세 곳이 한꺼번에 켜진다
    res = [seedRes(1, "s1"), seedRes(2, "s1"), seedRes(3, "s2"), seedRes(4, "s3")];
  } else {
    // 예약 열림 직후: 대표 점포 2곳만 약정
    shops = shops.map((s) => (s.id === "s1" || s.id === "s2" ? s : { ...s, pledge: null }));
  }
  return { alley, phase: "open", instant: true, shops, reservations: res, confirmedShopIds: [], seq: 100, updatedAt: 0 };
}
