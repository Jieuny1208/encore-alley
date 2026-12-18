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
    name: "인사동길", district: "인사동", area: "인사동", lat: 37.5741, lng: 126.9856, stage: "pilot", event: ev("인사동 일대 공연장", "토요일 저녁 국악 공연", "21:30", "인사동길", "21:30 ~ 23:30"),
    why: "외식업 다섯 곳 중 넷이 22시 전에 닫습니다. 금·토 22시에도 이 일대(종로1·2·3·4가동)에는 약 2.1만 명이 머뭅니다(생활인구, 2026.6.).",
    close: { rate: 80, n: 225, at: "2026.12.4.", roads: "인사동길 일대" }, plan: "광화문과 함께 2027년 6월 본 시범",
  },
  ddp: {
    name: "DDP 배후 골목", district: "동대문", area: "DDP(동대문디자인플라자)", lat: 37.566, lng: 127.0095, stage: "next", event: ev("DDP", "야간 전시·행사", "22:00", "DDP 배후 골목", "22:00 ~ 24:00"),
    why: "야간 전시와 행사가 늦게까지 이어지는 행사장 뒤 골목입니다. 도로마다 차이가 커서(장충단로13길 79%, 을지로43길 13%) 일찍 닫는 쪽 도로부터 시작합니다.",
    close: { rate: 61, n: 59, at: "2026.12.18.", roads: "장충단로13길·을지로43길·을지로45길" }, plan: "2028년 확대 대상 · 장충단로13길부터 점주 안내",
  },
  seongsu: {
    name: "성수 연무장길", district: "성수", area: "성수카페거리", lat: 37.5429, lng: 127.056, stage: "next", event: ev("성수 일대 공연장", "금요일 저녁 공연", "21:30", "성수 연무장길", "21:30 ~ 23:30"),
    why: "팝업과 전시가 몰리는 골목입니다. 낮과 저녁에는 붐비지만 외식업 열 곳 중 일곱 곳이 22시 전에 닫아, 팝업이 끝난 뒤 머물 가게가 부족합니다.",
    close: { rate: 70, n: 82, at: "2026.12.18.", roads: "연무장길" }, plan: "2028년 확대 대상 · 팝업 주최자 등록과 함께 시작",
  },
  kondae: {
    name: "건대 맛의 거리", district: "건대입구", area: "건대입구역", lat: 37.5415, lng: 127.068, stage: "compare", event: ev("건대 일대 공연장", "토요일 저녁 공연", "22:00", "건대 맛의 거리", "22:00 ~ 24:00"),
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
    name: "대학로 소극장 골목", district: "대학로", area: "혜화역", lat: 37.5822, lng: 127.0019, stage: "next", event: ev("대학로 일대 소극장", "저녁 연극", "21:30", "대학로 소극장 골목", "21:30 ~ 23:30"),
    why: "소극장이 모여 있어 소규모 공연이 거의 매일 끝나는 골목입니다. 외식업의 절반 가까이가 22시 전에 닫습니다. 조사한 가게 수가 적어 추가 조사가 필요합니다.",
    close: { rate: 45, n: 29, at: "2026.12.18.", roads: "대학로10길·대학로12길" }, plan: "2028년 확대 대상 · 소극장 주최자 등록과 함께 시작",
  },
  ikseon: {
    name: "익선동 한옥 골목", district: "익선동", area: "익선동", lat: 37.5743, lng: 126.9896, stage: "next", event: ev("익선동 일대 팝업·갤러리", "저녁 팝업·소규모 전시", "21:00", "익선동 한옥 골목", "21:00 ~ 23:00"),
    why: "한옥을 고친 가게에서 팝업과 소규모 전시가 자주 열리는 골목입니다. 외식업 열 곳 중 일곱 곳이 22시 전에 닫습니다.",
    close: { rate: 69, n: 42, at: "2026.12.18.", roads: "수표로28길·돈화문로11다길" }, plan: "2028년 확대 대상 · 인사동 시범 뒤 이웃 골목으로 확대",
  },
  hannam: {
    name: "한남동 골목", district: "한남동", area: "이태원 관광특구", lat: 37.5375, lng: 127.001, stage: "next", event: ev("한남동 일대 공연장·갤러리", "저녁 공연·전시", "22:00", "한남동 골목", "22:00 ~ 24:00"),
    why: "공연장과 갤러리, 브랜드 팝업이 모인 골목입니다. 외식업의 절반 가까이가 22시 전에 닫습니다. 실시간 인구는 가까운 이태원 관광특구 값을 씁니다.",
    close: { rate: 48, n: 40, at: "2026.12.18.", roads: "이태원로54길·이태원로42길" }, plan: "2028년 확대 대상 · 팝업 주최자 등록과 함께 시작",
  },
  seochon: {
    name: "서촌 자하문로 골목", district: "서촌", area: "서촌", lat: 37.5796, lng: 126.9712, stage: "next", event: ev("서촌 일대 갤러리", "저녁 소규모 전시·공연", "21:00", "서촌 자하문로 골목", "21:00 ~ 23:00"),
    why: "작은 갤러리와 공방 전시가 이어지는 골목입니다. 외식업 셋 중 둘이 22시 전에 닫습니다.",
    close: { rate: 65, n: 40, at: "2026.12.18.", roads: "자하문로7길·자하문로9길" }, plan: "2028년 확대 대상 · 광화문 시범 뒤 이웃 골목으로 확대",
  },
};

export const alleyId = (v: string | null | undefined) => (v && ALLEYS[v] ? v : DEFAULT_ALLEY);
export const eventOf = (alley?: string) => ALLEYS[alleyId(alley)].event;

/** 저장돼 있던 옛 상태(가게 6~8곳)에 새로 늘린 가상 점포를 덧붙인다. 기존 가게와 예약은 건드리지 않는다 */
export function withAllShops(s: State): State {
  if (s.shops.length >= SHOPS_PER_ALLEY) return s;
  const seed = makeState("start", s.alley).shops;
  const missing = seed.filter((v) => !s.shops.some((x) => x.id === v.id));
  return missing.length ? { ...s, shops: [...s.shops, ...missing] } : s;
}

export type Preset = "start" | "almost" | "empty";

const shop = (id: string, name: string, kind: string, seats: number, menu: string, menuPrice: number, n = 0, x = 0): Shop => ({
  id, name, kind, seats, menu, menuPrice, pledge: n ? { n, x } : null, pickup: false,
});

// 골목마다 가상 점포를 24곳으로 맞춘다. 앞쪽 대표 점포 뒤에 아래 목록에서 뽑아 채운다.
// [이름 뒷부분, 업종, 받을 수 있는 팀 수, 앙코르 메뉴, 가격]
const EXTRA: [string, string, number, string, number][] = [
  ["곱창", "한식", 6, "야채곱창 2인 세트", 42000],
  ["전집", "주점", 8, "모둠전과 막걸리", 38000],
  ["우동", "일식", 5, "심야 우동 2인 세트", 24000],
  ["이자카야", "주점", 6, "모둠 꼬치와 하이볼 2잔", 54000],
  ["화덕피자", "양식", 6, "화덕 피자와 맥주 2잔", 39000],
  ["짜장", "중식", 6, "짜장·탕수육 2인 세트", 34000],
  ["통닭", "치킨", 8, "옛날 통닭 한 마리 세트", 29000],
  ["김밥", "분식", 5, "김밥·라면 2인 세트", 18000],
  ["젤라또", "카페", 5, "젤라또 2컵과 커피", 16000],
  ["수제버거", "양식", 6, "버거 2개와 감자튀김", 32000],
  ["족발", "한식", 8, "반반 족발 세트", 46000],
  ["맥줏집", "주점", 8, "생맥주 2잔과 감자튀김", 28000],
  ["마라탕", "중식", 6, "마라탕 2인 세트", 30000],
  ["초밥", "일식", 5, "모둠 초밥 2인", 48000],
  ["빙수", "카페", 6, "팥빙수 2인", 18000],
  ["감자탕", "한식", 8, "감자탕 2인", 36000],
  ["오뎅바", "주점", 6, "오뎅탕과 사케 2잔", 36000],
  ["즉석떡볶이", "분식", 6, "즉석 떡볶이 2인", 22000],
];
// 골목별로 가게 이름 앞에 붙이는 말 (모두 지어낸 가상 점포 이름이다)
const PREFIX: Record<string, string[]> = {
  gwanghwamun: ["새문안", "세종로", "당주동", "경희궁길", "정동", "신문로"],
  insadong: ["인사", "낙원", "관훈", "쌈지길", "북촌", "안국"],
  ddp: ["동대문", "을지", "장충", "광희", "신당", "밤샘"],
  seongsu: ["성수", "연무장", "뚝섬", "서울숲", "공장", "수제화"],
  kondae: ["건대", "자양", "화양", "로데오", "능동", "맛의거리"],
  jamsil: ["잠실", "새내", "석촌", "송파", "직관", "9회말"],
  yeouido: ["여의", "나루", "한강", "샛강", "벚꽃길", "불꽃"],
  daehakro: ["대학로", "혜화", "낙산", "마로니에", "소극장", "동숭"],
  ikseon: ["익선", "한옥", "돈화문", "수표로", "종로3가", "처마"],
  hannam: ["한남", "이태원", "언덕", "보광", "경리단", "우사단"],
  seochon: ["서촌", "통인", "자하문", "체부동", "누하", "옥인"],
};
export const SHOPS_PER_ALLEY = 24;
// 채워 넣는 가게의 조건. 절반은 약정, 절반은 약정 전. 「5곳 이상 함께 열면」처럼 문턱을 높게 둬서
// 대표 점포 몇 곳이 먼저 켜지고, 예약이 더 모이면 뒤따라 켜지게 한다
const EXTRA_PLEDGE = [[5, 2], [6, 1], [7, 2], [8, 2]];
const fill = (alley: string, list: Shop[], idOf: (n: number) => string): Shop[] => {
  const pre = PREFIX[alley] ?? PREFIX.gwanghwamun;
  const shift = Object.keys(PREFIX).indexOf(alley) * 5; // 골목마다 다른 업종부터 채운다
  const out = [...list];
  for (let j = 0; out.length < SHOPS_PER_ALLEY && j < EXTRA.length; j++) {
    const [tail, kind, seats, menu, price] = EXTRA[(j + shift) % EXTRA.length];
    const p = j % 2 === 0 ? EXTRA_PLEDGE[(j / 2) % EXTRA_PLEDGE.length] : [0, 0];
    // 이미 있는 가게와 이름이 겹치면 다음 앞말을 쓴다
    const name = pre.map((_, t) => `${pre[(j + t) % pre.length]} ${tail}`).find((v) => !out.some((x) => x.name === v))!;
    out.push(shop(idOf(out.length + 1), name, kind, seats, menu, price, p[0], p[1]));
  }
  return out;
};

const base = (): Shop[] => fill("gwanghwamun", [
  shop("s1", "달빛국수", "한식", 6, "앙코르 잔치국수 2인 세트", 38000, 2, 2),
  shop("s2", "새문안 포차", "주점", 8, "커튼콜 안주 한 상", 52000, 2, 2),
  shop("s3", "광화문 솥밥", "한식", 5, "밤 솥밥 정식", 44000, 3, 1),
  shop("s4", "모퉁이 와인바", "주점", 4, "피날레 와인 페어링", 68000, 3, 2),
  shop("s5", "골목 다방", "카페", 6, "심야 디저트 플레이트", 24000, 4, 1),
  shop("s6", "야심 분식", "분식", 6, "공연 뒤 떡볶이 세트", 26000),
  shop("s7", "해치 치킨", "치킨", 8, "앙코르 반반 세트", 36000),
  shop("s8", "마지막 한 잔", "주점", 5, "막차 전 하이볼 세트", 40000),
], (n) => "s" + n);

// 확대 후보 골목의 대표 가상 점포 6곳 (앞 4곳은 약정, 뒤 2곳은 약정 전). 나머지는 fill 이 24곳까지 채운다
const OTHER: Record<string, [string, string, number, string, number][]> = {
  insadong: [["인사 한정식", "한식", 6, "국악 뒤 한 상 2인", 56000], ["쌈지 막걸리", "주점", 8, "막걸리와 전 세트", 42000], ["북촌 찻집", "카페", 5, "심야 다과 세트", 22000], ["낙원 국밥", "한식", 6, "밤 국밥 2인", 24000], ["골동 와인", "주점", 4, "와인 페어링", 66000], ["종로 만두", "분식", 6, "야식 만두 세트", 21000]],
  ddp: [["동대문 닭한마리", "한식", 8, "닭한마리 2인", 34000], ["을지 골뱅이", "주점", 8, "골뱅이와 맥주 세트", 39000], ["밤샘 칼국수", "한식", 6, "칼국수 2인 세트", 22000], ["패션거리 포차", "주점", 6, "야간 안주 한 상", 48000], ["심야 베이커리", "카페", 5, "디저트 플레이트", 23000], ["장충 족발", "한식", 6, "족발 중 세트", 41000]],
  seongsu: [["연무장 화덕", "양식", 6, "화덕 피자 2인 세트", 46000], ["수제화 포차", "주점", 8, "커튼콜 안주 한 상", 50000], ["성수 로스터스", "카페", 6, "심야 디저트 세트", 24000], ["뚝섬 솥밥", "한식", 5, "밤 솥밥 정식", 44000], ["공장 맥주", "주점", 8, "수제 맥주 샘플러", 38000], ["서울숲 분식", "분식", 6, "떡볶이 세트", 25000]],
  kondae: [["양꼬치 한 판", "중식", 8, "양꼬치 2인 세트", 42000], ["건대 호프", "주점", 8, "치킨과 맥주 세트", 37000], ["자양 국수", "한식", 6, "잔치국수 2인", 20000], ["로데오 와인", "주점", 4, "와인 페어링", 64000], ["밤 타코", "양식", 5, "타코 플래터", 33000], ["호수 다방", "카페", 6, "디저트 플레이트", 22000]],
  jamsil: [["새내 삼겹", "한식", 8, "삼겹살 2인 세트", 44000], ["직관 호프", "주점", 10, "경기 뒤 치맥 세트", 36000], ["잠실 해장국", "한식", 6, "해장국 2인", 22000], ["석촌 이자카야", "주점", 5, "모둠 꼬치 세트", 52000], ["9회말 분식", "분식", 6, "떡볶이 세트", 24000], ["호수 카페", "카페", 6, "심야 디저트 세트", 23000]],
  daehakro: [["혜화 칼국수", "한식", 6, "칼국수 2인 세트", 22000], ["막 내린 포차", "주점", 8, "커튼콜 안주 한 상", 46000], ["낙산 솥밥", "한식", 5, "밤 솥밥 정식", 42000], ["소극장 와인", "주점", 4, "와인 2잔과 플레이트", 52000], ["마로니에 찻집", "카페", 6, "심야 디저트 세트", 22000], ["동숭 통닭", "치킨", 8, "옛날 통닭과 맥주", 34000]],
  ikseon: [["익선 한옥 주점", "주점", 6, "전통주와 전 세트", 44000], ["골목 만두", "한식", 6, "만두전골 2인", 36000], ["처마 밑 찻집", "카페", 5, "심야 다과 세트", 22000], ["낙원 화덕", "양식", 6, "화덕 피자 2인 세트", 46000], ["돈화문 국밥", "한식", 8, "국밥 2인", 20000], ["한옥 와인", "주점", 4, "와인 2잔과 플레이트", 54000]],
  hannam: [["한남 파스타", "양식", 6, "파스타 2인 세트", 52000], ["언덕 위 와인", "주점", 5, "와인 2잔과 플레이트", 58000], ["커튼콜 이자카야", "주점", 6, "꼬치와 하이볼 세트", 48000], ["한강진 솥밥", "한식", 5, "밤 솥밥 정식", 44000], ["전시 뒤 디저트", "카페", 6, "심야 디저트 세트", 26000], ["한남 수제버거", "양식", 8, "버거 2인 세트", 38000]],
  seochon: [["서촌 막걸리", "주점", 8, "막걸리와 전 세트", 42000], ["통인 국수", "한식", 6, "잔치국수 2인", 20000], ["자하문 솥밥", "한식", 5, "밤 솥밥 정식", 44000], ["옥인 와인", "주점", 4, "와인 2잔과 플레이트", 52000], ["골목 찻집", "카페", 5, "심야 다과 세트", 22000], ["체부동 화덕", "양식", 6, "화덕 피자 2인 세트", 46000]],
  yeouido: [["나루 국수", "한식", 6, "잔치국수 2인", 20000], ["한강 포차", "주점", 8, "야간 안주 한 상", 49000], ["여의 솥밥", "한식", 5, "밤 솥밥 정식", 44000], ["불꽃 치킨", "치킨", 8, "반반 세트", 36000], ["강변 와인", "주점", 4, "와인 페어링", 66000], ["샛강 다방", "카페", 6, "디저트 플레이트", 22000]],
};
const PLEDGE = [[2, 2], [2, 1], [3, 1], [3, 2]];
const others = (alley: string): Shop[] =>
  fill(alley, OTHER[alley].map(([name, kind, seats, menu, price], i) => shop(`${alley}-${i + 1}`, name, kind, seats, menu, price, PLEDGE[i]?.[0] ?? 0, PLEDGE[i]?.[1] ?? 0)), (n) => `${alley}-${n}`);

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
