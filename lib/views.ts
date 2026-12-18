import { perkOf,
  CARD, DEPOSIT_PER_PERSON, breakEvenTeams, computeBundle, countByShop, needForSize, netIncome, recommend, relaxOptions,
  type Reservation, type State,
} from "./engine";
import { ALLEYS, alleyId, eventOf } from "./seed";
import { menuBoard } from "./menu";
import { REAL_MENUS_AT } from "./realMenus";
import { REAL_WALK } from "./realWalk";

/** 공연장에서 이 가게까지 걷는 길: 걸리는 시간(분)과 거리(m). 길을 구하지 못한 가게는 null */
const walkOf = (alley: string | undefined, name: string): number | null => REAL_WALK[alleyId(alley)]?.[name]?.[1] ?? null;
const walkMOf = (alley: string | undefined, name: string): number | null => REAL_WALK[alleyId(alley)]?.[name]?.[0] ?? null;

/** 예약번호: 관객 입장 QR과 점주 예약 목록을 짝짓는 번호 */
export const resNo = (id: string) => (id.startsWith("seed") ? `S-${id.slice(4).padStart(3, "0")}` : `A-${id.replace(/\D/g, "").padStart(3, "0")}`);

const fin = (n: number) => (Number.isFinite(n) ? n : -1); // JSON에는 Infinity가 없어서 -1로 보낸다

function gaugeOf(s: State) {
  const counts = countByShop(s);
  const lit = s.phase === "open" ? computeBundle(s.shops, counts) : s.confirmedShopIds;
  const first = needForSize(s.shops, counts, 1);
  const more = needForSize(s.shops, counts, lit.length + 1);
  return {
    lit,
    // 골목이 켜지기까지 필요한 예약 수 (골목 합계만 공개)
    need: fin(first.need), have: first.have, total: first.total,
    // 가게를 한 곳 더 켜기까지 필요한 예약 수
    moreNeed: fin(more.need),
  };
}

const mine = (r: Reservation, s: State) => {
  const shop = s.shops.find((v) => v.id === r.shopId)!;
  const deposit = r.party * DEPOSIT_PER_PERSON;
  return {
    id: r.id, no: resNo(r.id), shopId: r.shopId, shopName: shop.name, menu: shop.menu, walk: walkOf(s.alley, shop.name), walkM: walkMOf(s.alley, shop.name), nick: r.nick, party: r.party, status: r.status,
    lit: r.lit, checkedIn: r.checkedIn, bill: r.bill, paid: r.paid, deposit, ticket: !!r.ticket, perk: perkOf(shop),
    due: r.bill == null ? null : Math.max(0, r.bill - deposit),
    // 확정 전에는 언제든, 확정 뒤에는 공연이 시작되기 전까지 취소할 수 있다
    canCancel: r.status === "held" || (r.status === "confirmed" && !r.checkedIn && r.bill == null && !r.noShow && !s.started && !s.closed),
    started: !!s.started || !!s.closed,
    movedFrom: r.movedFrom ? (s.shops.find((v) => v.id === r.movedFrom)?.name ?? null) : null,
  };
};

/** 관객 화면: 다른 점주의 조건(N, X)은 보내지 않는다 */
export function audienceView(s: State, cid: string) {
  const counts = countByShop(s);
  const g = gaugeOf(s);
  const rec = s.phase === "open" ? recommend(s.shops, counts) : [];
  const shops = s.shops.map((v) => {
    const r = rec.find((x) => x.shopId === v.id);
    const isLit = g.lit.includes(v.id);
    return {
      id: v.id, name: v.name, kind: v.kind, cat: v.cat ?? v.kind, addr: v.addr ?? "", closes: v.closes ?? "", menu: v.menu, menuPrice: v.menuPrice, perk: perkOf(v), menus: menuBoard(v, alleyId(s.alley)), walk: walkOf(s.alley, v.name), walkM: walkMOf(s.alley, v.name),
      pledged: !!v.pledge, lit: isLit, count: counts[v.id] ?? 0, seatsLeft: Math.max(0, v.seats - (counts[v.id] ?? 0)),
      grows: r?.grows ?? 0, closer: r?.closer ?? false, pickup: v.pickup,
      canReserve:
        !s.closed && (s.phase === "open" ? !!v.pledge : s.phase === "confirmed" && isLit) && (counts[v.id] ?? 0) < v.seats,
    };
  });
  return {
    role: "audience" as const, event: eventOf(s.alley), phase: s.phase, closed: !!s.closed, instant: s.instant, deposit: DEPOSIT_PER_PERSON, menusAt: REAL_MENUS_AT,
    gauge: { need: g.need, have: g.have, total: g.total, moreNeed: g.moreNeed, litCount: g.lit.length },
    shops,
    mine: s.reservations.filter((r) => r.cid === cid && r.status !== "cancelled").map((r) => mine(r, s)),
    // 무산됐을 때 취소된 내 예약 (결제 0원으로 남겨 보여 준다)
    cancelled: s.phase === "failed" ? s.reservations.filter((r) => r.cid === cid && r.status === "cancelled").map((r) => ({ id: r.id, shopName: s.shops.find((v) => v.id === r.shopId)?.name ?? "", party: r.party })) : [],
    lighters: s.reservations.filter((r) => r.lit > 0 && r.status !== "cancelled").map((r) => ({ nick: r.nick, lit: r.lit })),
    updatedAt: s.updatedAt,
  };
}

/** 점주 화면: 내 가게 조건과 예약만. 다른 가게는 합계 숫자로만 */
export function ownerView(s: State, shopId: string) {
  const shop = s.shops.find((v) => v.id === shopId);
  if (!shop) return null;
  const counts = countByShop(s);
  const g = gaugeOf(s);
  const count = counts[shop.id] ?? 0;
  const list = s.reservations
    .filter((r) => r.shopId === shop.id && r.status !== "cancelled")
    .map((r) => ({
      id: r.id, no: resNo(r.id), nick: r.nick, party: r.party, status: r.status, checkedIn: r.checkedIn, noShow: r.noShow,
      bill: r.bill, paid: r.paid, deposit: r.party * DEPOSIT_PER_PERSON, ticket: !!r.ticket,
    }));
  const paidTotal = list.filter((r) => r.paid).reduce((t, r) => t + (r.bill ?? 0), 0);
  const noShowTotal = list.filter((r) => r.noShow).reduce((t, r) => t + r.deposit, 0);
  // 손익은 이 가게 앙코르 메뉴 가격으로 계산한다. 상권 평균(CARD.ticket)은 비교값으로만 싣는다
  const mine = { ...CARD, ticket: shop.menuPrice > 0 ? shop.menuPrice : CARD.ticket };
  return {
    role: "owner" as const, event: eventOf(s.alley), phase: s.phase, closed: !!s.closed, instant: s.instant,
    shop: { id: shop.id, name: shop.name, kind: shop.kind, cat: shop.cat ?? shop.kind, addr: shop.addr ?? "", closes: shop.closes ?? "", seats: shop.seats, menu: shop.menu, menuPrice: shop.menuPrice, pledge: shop.pledge, pickup: shop.pickup, perk: perkOf(shop) },
    count, inBundle: g.lit.includes(shop.id), litCount: g.lit.length,
    pledgedCount: s.shops.filter((v) => v.pledge).length, shopCount: s.shops.length,
    alleyNeed: g.need,
    // 손익분기보다 낮은 예약 팀 수로 낮추라는 제안은 하지 않는다 (낮추면 열수록 손해가 된다)
    relax: s.phase === "open" ? relaxOptions(s.shops, counts, shop.id).filter((r) => r.field !== "x" || r.to >= breakEvenTeams({ ...CARD, ticket: shop.menuPrice })) : [],
    reservations: list,
    lateCancel: s.reservations.filter((r) => r.shopId === shop.id && r.status === "cancelled" && r.late).length,
    // 확정되던 순간의 예약 팀 수. 확정 뒤 취소로 약정 문턱 아래가 되면 사장님에게 경고한다
    countAtConfirm: s.confirmedCounts?.[shop.id] ?? null,
    belowPledge: s.phase === "confirmed" && s.confirmedShopIds.includes(shop.id) && !!shop.pledge && count < shop.pledge.x,
    netNow: netIncome(count, mine),
    card: {
      ...mine, recommendX: breakEvenTeams(mine), areaTicket: CARD.ticket, areaNet2: netIncome(2),
      // net: 내 앙코르 메뉴만 주문(가장 적게 잡은 값), area: 상권 평균 건당 결제액(추가 주문 포함)
      rows: [0, 1, 2, 3, 4].map((n) => ({ teams: n, sales: n * mine.ticket, net: netIncome(n, mine), area: netIncome(n) })),
    },
    settle: {
      paidTotal, noShowTotal,
      fee: Math.round(paidTotal * CARD.feeRate),
      payout: Math.round(paidTotal * (1 - CARD.feeRate)) + noShowTotal,
    },
    updatedAt: s.updatedAt,
  };
}

/** 운영·시연·자치구 화면: 전체 */
export function adminView(s: State, store: string, reveal = false) {
  const counts = countByShop(s);
  const g = gaugeOf(s);
  const pledged = s.shops.filter((v) => v.pledge).length;
  const active = s.reservations.filter((r) => r.status === "held" || r.status === "confirmed");
  const confirmedRes = s.reservations.filter((r) => r.status === "confirmed");
  const paid = confirmedRes.filter((r) => r.paid);
  const rec = s.phase === "open" ? recommend(s.shops, counts) : [];
  const price = (id: string) => s.shops.find((v) => v.id === id)?.menuPrice ?? 0;
  return {
    role: "admin" as const, event: eventOf(s.alley), phase: s.phase, instant: s.instant, store,
    gauge: { need: g.need, have: g.have, total: g.total, moreNeed: g.moreNeed, litCount: g.lit.length },
    shops: s.shops.map((v) => ({
      id: v.id, name: v.name, kind: v.kind, cat: v.cat ?? v.kind, addr: v.addr ?? "", closes: v.closes ?? "", seats: v.seats, pledged: !!v.pledge, pledge: reveal ? v.pledge : null, count: counts[v.id] ?? 0,
      lit: g.lit.includes(v.id), pickup: v.pickup, menuPrice: v.menuPrice,
      // 확정 근거는 확정되던 순간의 값으로 고정한다. 그 뒤 취소·추가는 따로 센다
      countAt: s.phase === "confirmed" ? (s.confirmedCounts?.[v.id] ?? null) : null,
      late: s.reservations.filter((r) => r.shopId === v.id && r.status === "cancelled" && r.late).length,
      grows: rec.find((x) => x.shopId === v.id)?.grows ?? 0,
      cancelled: s.reservations.filter((r) => r.shopId === v.id && r.status === "cancelled").length,
      canAdd: !s.closed && (s.phase === "open" ? !!v.pledge : s.phase === "confirmed" && s.confirmedShopIds.includes(v.id)) && (counts[v.id] ?? 0) < v.seats,
    })),
    lighters: s.reservations.filter((r) => r.lit > 0 && r.status !== "cancelled").map((r) => ({ nick: r.nick, lit: r.lit })),
    stats: {
      shopCount: s.shops.length, pledged, lit: g.lit.length,
      joinRate: s.shops.length ? pledged / s.shops.length : 0, // 연장 참여 전환율
      confirmRate: pledged ? g.lit.length / pledged : 0, // 점포 확정률
      nightOpenRate: s.shops.length ? g.lit.length / s.shops.length : 0, // 골목 야간 영업률
      reservations: active.length,
      people: active.reduce((t, r) => t + r.party, 0),
      deposits: confirmedRes.reduce((t, r) => t + r.party * DEPOSIT_PER_PERSON, 0),
      paidCount: paid.length,
      paidTotal: paid.reduce((t, r) => t + (r.bill ?? 0), 0),
      checkedIn: confirmedRes.filter((r) => r.checkedIn).length,
      confirmedCount: confirmedRes.length,
      needMove: s.reservations.filter((r) => r.status === "needs_move").length,
      billed: confirmedRes.filter((r) => r.bill != null).length,
      noShow: confirmedRes.filter((r) => r.noShow).length,
      // 예상 추가 매출: 확정 예약이 앙코르 메뉴를 한 번씩 먹는다고 볼 때 (청구된 식대가 있으면 그 값)
      expected: confirmedRes.filter((r) => !r.noShow).reduce((t, r) => t + (r.bill ?? price(r.shopId)), 0),
      // 같은 예약을 상권 평균 건당 결제액(추가 주문 포함)으로 본 값. 화면에는 위 값과 함께 기준을 밝혀 보여 준다
      expectedArea: confirmedRes.filter((r) => !r.noShow).length * CARD.ticket,
      lateCancel: s.reservations.filter((r) => r.status === "cancelled" && r.late).length,
      closed: !!s.closed, started: !!s.started || !!s.closed,
    },
    log: [...(s.log ?? [])].reverse(),
    updatedAt: s.updatedAt,
  };
}

/** 내 예약 화면: 모든 골목에서 이 기기로 한 예약만 모은다 */
export function myView(ids: string[], states: State[], cid: string) {
  const list = states.flatMap((s, i) => {
    const g = gaugeOf(s);
    const a = ALLEYS[ids[i]];
    return s.reservations
      .filter((r) => r.cid === cid && (r.status !== "cancelled" || s.phase === "failed"))
      .map((r) => ({ ...mine(r, s), alley: ids[i], alleyName: a.name, district: a.district, event: a.event, phase: s.phase, need: g.need, litCount: g.lit.length }));
  });
  return { role: "my" as const, list };
}

export type MyView = ReturnType<typeof myView>;
export type AudienceView = ReturnType<typeof audienceView>;
export type OwnerView = NonNullable<ReturnType<typeof ownerView>>;
export type AdminView = ReturnType<typeof adminView>;

/** 지도 화면: 모든 골목의 요약 (합계만) */
export function alleySummary(id: string, s: State) {
  const g = gaugeOf(s);
  const counts = countByShop(s);
  const a = ALLEYS[id];
  return {
    id, name: a.name, district: a.district, area: a.area, lat: a.lat, lng: a.lng, stage: a.stage, event: a.event, phase: s.phase,
    need: g.need, shopCount: s.shops.length, pledged: s.shops.filter((v) => v.pledge).length, lit: g.lit.length,
    seatsLeft: s.shops.filter((v) => g.lit.includes(v.id)).reduce((t, v) => t + Math.max(0, v.seats - (counts[v.id] ?? 0)), 0),
  };
}
export type AlleySummary = ReturnType<typeof alleySummary>;

/** 자치구 화면: 골목별 지표와 전체 합계 (점주별 조건은 싣지 않는다) */
export function guView(ids: string[], states: State[]) {
  const rows = ids.map((id, i) => {
    const s = states[i];
    const a = adminView(s, "");
    return {
      id, name: ALLEYS[id].name, district: ALLEYS[id].district, area: ALLEYS[id].area, stage: ALLEYS[id].stage, phase: s.phase, need: a.gauge.need,
      shopCount: a.stats.shopCount, pledged: a.stats.pledged, lit: a.stats.lit, reservations: a.stats.reservations, people: a.stats.people,
      checkedIn: a.stats.checkedIn, confirmedCount: a.stats.confirmedCount, paidTotal: a.stats.paidTotal, paidCount: a.stats.paidCount,
      expected: a.stats.expected,
    };
  });
  const sum = (k: "shopCount" | "pledged" | "lit" | "reservations" | "people" | "checkedIn" | "confirmedCount" | "paidTotal" | "paidCount" | "expected") => rows.reduce((t, r) => t + r[k], 0);
  const total = {
    alleys: rows.length, onAlleys: rows.filter((r) => r.lit > 0).length,
    shopCount: sum("shopCount"), pledged: sum("pledged"), lit: sum("lit"), reservations: sum("reservations"), people: sum("people"),
    checkedIn: sum("checkedIn"), confirmedCount: sum("confirmedCount"), paidTotal: sum("paidTotal"), paidCount: sum("paidCount"), expected: sum("expected"),
  };
  return { role: "gu" as const, rows, total };
}
export type GuView = ReturnType<typeof guView>;
