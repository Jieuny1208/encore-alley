// 앙코르 골목 핵심 로직 (순수 함수만 둔다. 다른 파일을 불러오지 않는다)
// 기획안 4-3 「골목 약정 보드」의 규칙을 그대로 옮긴 것.

export type Pledge = {
  n: number; // 나 포함 N곳 이상이 열어야
  x: number; // 내 가게 예약이 X건 이상이어야
};

export type Shop = {
  id: string;
  name: string;
  kind: string; // 묶은 업종 (한식·주점·카페 …)
  cat?: string; // 지도 서비스에 공개된 업종 (곰탕, 와인바 …)
  addr?: string; // 도로명 주소 (실제 가게)
  closes?: string; // 공개된 평소 영업 종료 시각 (조사일 기준)
  seats: number; // 연장영업 2시간 동안 받을 수 있는 예약 팀 수
  menu: string; // 앙코르 메뉴
  menuPrice: number;
  pledge: Pledge | null;
  pickup: boolean; // 묶음에서 빠졌을 때 포장 픽업으로 여는지
  perk?: string; // 티켓을 인증한 손님에게 내놓는 서비스 (가게가 고른다. 없으면 빈 글자)
};

/** 티켓 인증 손님에게 가게가 내놓을 수 있는 서비스. 식대를 깎는 할인이 아니라 가게가 고르는 덤이다 */
export const PERKS = ["웰컴 음료 1잔", "사이드 메뉴 1개 서비스", "티켓 손님 전용 세트"] as const;
const KIND_PERK: Record<string, string> = { 주점: PERKS[0], 카페: PERKS[0] };
/** 가게의 혜택. 아직 고른 적 없는 가게는(시연) 약정한 곳만 업종에 맞춘 예시로 채운다 */
export const perkOf = (s: Shop): string => s.perk ?? (s.pledge ? (KIND_PERK[s.kind] ?? PERKS[1]) : "");

export type ResStatus = "held" | "confirmed" | "needs_move" | "cancelled";

export type Reservation = {
  id: string;
  shopId: string;
  cid: string; // 관객 기기 식별자
  nick: string;
  party: number;
  status: ResStatus;
  at: number;
  lit: number; // 이 예약으로 새로 켜진 가게 수 (점등자 기록)
  checkedIn: boolean;
  noShow: boolean;
  bill: number | null; // 점주가 청구한 식대
  paid: boolean;
  movedFrom: string | null;
  ticket?: boolean; // 공연·전시 티켓을 인증하고 예약했는지
  late?: boolean; // 확정된 뒤(공연 시작 전)에 손님이 취소했는지
};

export type Phase = "open" | "confirmed" | "failed";

export type State = {
  alley?: string; // 골목 식별자 (없으면 광화문)
  phase: Phase;
  instant: boolean; // 시연용 즉시 확정
  shops: Shop[];
  reservations: Reservation[];
  confirmedShopIds: string[];
  confirmedCounts?: Record<string, number>; // 확정되던 순간의 가게별 예약 팀 수 (확정 근거는 이 값으로 고정해 보여 준다)
  seq: number;
  updatedAt: number;
  closed?: boolean; // 시연에서 '영업 종료'로 넘겼는지
  started?: boolean; // 시연에서 '공연 시작'으로 넘겼는지. 이때부터 확정 예약은 취소할 수 없다
  log?: { t: number; text: string }[]; // 최근 기록 (확정 근거를 보여 주는 데 쓴다)
};

/**
 * 예약금(1인). 시범 단계는 0원이다: 카드 등록도 결제도 없이 예약만 받는다.
 * 멘토 피드백(예약금은 초기 유입의 큰 허들)에 따라 바꿨다. 노쇼 2번째는 경고, 3번째부터 보증금을 건다. 금액은 시범 운영 결과로 정한다(본 운영 계획).
 */
export const DEPOSIT_PER_PERSON = 0;

const ACTIVE: ResStatus[] = ["held", "confirmed"];

/** 가게별 유효 예약 건수(팀 수) */
export function countByShop(state: State): Record<string, number> {
  const c: Record<string, number> = {};
  for (const s of state.shops) c[s.id] = 0;
  for (const r of state.reservations) {
    if (ACTIVE.includes(r.status)) c[r.shopId] = (c[r.shopId] ?? 0) + 1;
  }
  return c;
}

/**
 * 묶음 확정.
 * ① 예약이 문턱(X건)을 넘은 점포만 후보
 * ② 문턱(N곳) 순으로 정렬해 k번째 문턱이 k 이하인 최대 k곳을 확정
 */
export function computeBundle(shops: Shop[], counts: Record<string, number>): string[] {
  const cand = shops
    .filter((s) => s.pledge && (counts[s.id] ?? 0) >= s.pledge.x)
    .sort((a, b) => a.pledge!.n - b.pledge!.n || a.id.localeCompare(b.id));
  let k = 0;
  for (let i = 0; i < cand.length; i++) {
    if (cand[i].pledge!.n <= i + 1) k = i + 1;
  }
  return cand.slice(0, k).map((s) => s.id);
}

export type Need = {
  need: number; // 추가로 필요한 최소 예약 수 (불가능하면 Infinity)
  have: number; // 그 묶음에서 이미 채워진 예약 수
  total: number; // 그 묶음이 요구하는 예약 수 합계
  target: string[]; // 가장 적은 예약으로 성립하는 묶음
};

/**
 * 가게가 size곳 이상인 묶음이 성립하려면 골목 전체에서 예약이 최소 몇 건 더 필요한지.
 * 점등 게이지가 쓰는 값. 개별 점포의 조건은 드러내지 않고 합계만 돌려준다.
 */
export function needForSize(shops: Shop[], counts: Record<string, number>, size = 1): Need {
  const pledged = shops.filter((s) => s.pledge && s.pledge.x <= s.seats);
  let best: Need = { need: Infinity, have: 0, total: 0, target: [] };
  for (let k = Math.max(1, size); k <= pledged.length; k++) {
    const elig = pledged
      .filter((s) => s.pledge!.n <= k)
      .map((s) => {
        const c = counts[s.id] ?? 0;
        return { id: s.id, cost: Math.max(0, s.pledge!.x - c), x: s.pledge!.x };
      })
      .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));
    if (elig.length < k) continue;
    const pick = elig.slice(0, k);
    const need = pick.reduce((t, e) => t + e.cost, 0);
    if (need < best.need) {
      const total = pick.reduce((t, e) => t + e.x, 0);
      best = { need, have: total - need, total, target: pick.map((e) => e.id) };
    }
  }
  return best;
}

export type Recommend = {
  shopId: string;
  grows: number; // 예약 1건으로 새로 켜지는 가게 수
  closer: boolean; // 켜지지는 않아도 골목 점등까지 1건 줄어드는지
};

/**
 * 점화 추천: 예약 1건의 묶음 기여 계산.
 * grows: 그 예약으로 바로 켜지는 가게 수.
 * closer: 바로 켜지지는 않지만, 가장 적은 예약으로 성립하는 묶음에 들어 있어 점등을 1건 앞당기는 가게.
 */
export function recommend(shops: Shop[], counts: Record<string, number>): Recommend[] {
  const before = computeBundle(shops, counts).length;
  const target = needForSize(shops, counts, before + 1).target;
  const out: Recommend[] = [];
  for (const s of shops) {
    if (!s.pledge) continue;
    const c = counts[s.id] ?? 0;
    if (c >= s.seats) continue;
    const grows = computeBundle(shops, { ...counts, [s.id]: c + 1 }).length - before;
    const closer = target.includes(s.id) && c < s.pledge.x;
    if (grows > 0 || closer) out.push({ shopId: s.id, grows, closer });
  }
  return out.sort((a, b) => b.grows - a.grows || Number(b.closer) - Number(a.closer));
}

export type Relax = { field: "n" | "x"; to: number };

/** 문턱 완화 제안: 문턱을 1 낮추면 내 가게가 묶음에 들어가는 점주에게만 */
export function relaxOptions(shops: Shop[], counts: Record<string, number>, shopId: string): Relax[] {
  const me = shops.find((s) => s.id === shopId);
  if (!me?.pledge) return [];
  if (computeBundle(shops, counts).includes(shopId)) return [];
  const out: Relax[] = [];
  const tryWith = (p: Pledge) =>
    computeBundle(
      shops.map((s) => (s.id === shopId ? { ...s, pledge: p } : s)),
      counts,
    ).includes(shopId);
  if (me.pledge.n > 1 && tryWith({ ...me.pledge, n: me.pledge.n - 1 })) out.push({ field: "n", to: me.pledge.n - 1 });
  if (me.pledge.x > 1 && tryWith({ ...me.pledge, x: me.pledge.x - 1 })) out.push({ field: "x", to: me.pledge.x - 1 });
  return out;
}

/** 마감 처리: 묶음이 있으면 예약 확정, 없으면 자동 취소 */
export function confirm(state: State): State {
  if (state.phase !== "open") return state;
  const counts = countByShop(state);
  const bundle = computeBundle(state.shops, counts);
  if (bundle.length === 0) {
    return {
      ...state,
      phase: "failed",
      confirmedShopIds: [],
      reservations: state.reservations.map((r) => (r.status === "held" ? { ...r, status: "cancelled" } : r)),
    };
  }
  return {
    ...state,
    phase: "confirmed",
    confirmedShopIds: bundle,
    confirmedCounts: Object.fromEntries(bundle.map((id) => [id, counts[id] ?? 0])),
    reservations: state.reservations.map((r) =>
      r.status !== "held" ? r : { ...r, status: bundle.includes(r.shopId) ? "confirmed" : "needs_move" },
    ),
  };
}

export function seatsLeft(state: State, shopId: string): number {
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return 0;
  return Math.max(0, shop.seats - (countByShop(state)[shopId] ?? 0));
}

// ── 손익 카드 ─────────────────────────────────────────────
// 기획안 7-1 점주 효과와 같은 계산:
// 예약 2팀(17.2만 원) → 2시간 실수령 5.7만 원, 손님이 없으면 -4.6만 원
// (기획안은 수수료 8%로 5.2만 원이었다. 사장님 부담을 최대 5%로 낮추면서 5.7만 원이 됐다)
export const CARD = {
  ticket: 86000, // 건당 결제액 (광화문역 상권 21~24시, 추정매출-상권)
  costRate: 0.35, // 식재료 원가율 (가정)
  feeRate: 0.05, // 사장님 부담 상한: 플랫폼 2% + 결제대행 실비 약 3% (가정)
  labor: 31000, // 근무자 1명 2시간, 야간 가산 포함
  utility: 15000, // 공과금
};

export function netIncome(teams: number, c = CARD): number {
  return Math.round(teams * c.ticket * (1 - c.costRate - c.feeRate) - (c.labor + c.utility));
}

/** 예시 가게(한식)의 앙코르 메뉴 가격. 손익을 가장 적게 잡을 때 쓰는 값 (시연용 가정, seed 의 한식 가격과 같다) */
export const FLOOR_TICKET = 40000;

/**
 * 손익을 보는 두 기준. 모든 화면이 이 두 값을 같은 이름으로 함께 보여 준다.
 * floor: 1팀이 앙코르 메뉴 하나만 주문한다고 본 가장 적은 값
 * area: 추가 주문까지 포함된 상권 평균 건당 결제액(CARD.ticket)으로 본 값
 */
export function incomeBoth(teams: number, menuPrice = FLOOR_TICKET) {
  return { floor: netIncome(teams, { ...CARD, ticket: menuPrice }), area: netIncome(teams) };
}

/** 권장 문턱: 손익분기를 넘는 최소 예약 건수 */
export function breakEvenTeams(c = CARD): number {
  const per = c.ticket * (1 - c.costRate - c.feeRate);
  return Math.max(1, Math.ceil((c.labor + c.utility) / per));
}
