import {
  computeBundle, confirm, countByShop, type Reservation, type State,
} from "./engine";
import { makeState, type Preset } from "./seed";

export type Action =
  | { type: "reserve"; cid: string; nick: string; shopId: string; party: number }
  | { type: "cancel"; cid: string; resId: string }
  | { type: "move"; cid: string; resId: string; shopId: string }
  | { type: "pay"; cid: string; resId: string }
  | { type: "pledge"; shopId: string; n: number; x: number; menu?: string; menuPrice?: number }
  | { type: "unpledge"; shopId: string }
  | { type: "pickup"; shopId: string; on: boolean }
  | { type: "checkin"; shopId: string; resId: string }
  | { type: "bill"; shopId: string; resId: string; amount: number }
  | { type: "noshow"; shopId: string; resId: string }
  | { type: "confirmNow" }
  | { type: "instant"; on: boolean }
  | { type: "reset"; preset: Preset };

export class ActionError extends Error {}
const fail = (m: string): never => {
  throw new ActionError(m);
};
const int = (v: unknown, lo: number, hi: number, name: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) fail(`${name} 값이 올바르지 않아요.`);
  return n;
};
const text = (v: unknown, max: number): string => String(v ?? "").trim().slice(0, max);

/** 상태에 동작 하나를 적용해 새 상태를 돌려준다. 잘못된 요청은 ActionError. */
export function apply(state: State, a: Action, now: number): State {
  let s: State = { ...state, updatedAt: now };
  const shopOf = (id: string) => s.shops.find((x) => x.id === id) ?? fail("가게를 찾을 수 없어요.");
  const resOf = (id: string) => s.reservations.find((x) => x.id === id) ?? fail("예약을 찾을 수 없어요.");
  const patchRes = (id: string, p: Partial<Reservation>) => {
    s = { ...s, reservations: s.reservations.map((r) => (r.id === id ? { ...r, ...p } : r)) };
  };
  const left = (shopId: string) => shopOf(shopId).seats - (countByShop(s)[shopId] ?? 0);

  switch (a.type) {
    case "reserve": {
      const shop = shopOf(a.shopId);
      const party = int(a.party, 1, 8, "인원");
      const cid = text(a.cid, 40) || fail("기기 정보가 없어요.");
      const nick = text(a.nick, 12) || "관객";
      if (s.phase === "failed") fail("이번 공연은 연장영업이 성사되지 않았어요.");
      if (s.phase === "confirmed" && !s.confirmedShopIds.includes(shop.id)) fail("확정된 가게만 예약할 수 있어요.");
      if (s.phase === "open" && !shop.pledge) fail("아직 약정하지 않은 가게예요.");
      if (left(shop.id) <= 0) fail("남은 자리가 없어요.");
      if (s.reservations.some((r) => r.cid === cid && (r.status === "held" || r.status === "confirmed" || r.status === "needs_move")))
        fail("이미 예약이 있어요. 한 공연에 한 건만 예약할 수 있어요.");
      const before = computeBundle(s.shops, countByShop(s)).length;
      const seq = s.seq + 1;
      const r: Reservation = {
        id: "r" + seq, shopId: shop.id, cid, nick, party,
        status: s.phase === "confirmed" ? "confirmed" : "held",
        at: now, lit: 0, checkedIn: false, noShow: false, bill: null, paid: false, movedFrom: null,
      };
      s = { ...s, seq, reservations: [...s.reservations, r] };
      if (s.phase === "open") {
        const grew = computeBundle(s.shops, countByShop(s)).length - before;
        if (grew > 0) patchRes(r.id, { lit: grew });
      }
      break;
    }
    case "cancel": {
      const r = resOf(a.resId);
      if (r.cid !== a.cid) fail("내 예약이 아니에요.");
      if (r.status === "confirmed") fail("확정된 예약은 취소할 수 없어요. 예약금이 결제됐어요.");
      if (r.status === "cancelled") break;
      patchRes(r.id, { status: "cancelled" });
      break;
    }
    case "move": {
      const r = resOf(a.resId);
      if (r.cid !== a.cid) fail("내 예약이 아니에요.");
      if (r.status !== "needs_move") fail("옮길 수 있는 예약이 아니에요.");
      const to = shopOf(a.shopId);
      if (!s.confirmedShopIds.includes(to.id)) fail("확정된 가게로만 옮길 수 있어요.");
      if (left(to.id) <= 0) fail("남은 자리가 없어요.");
      patchRes(r.id, { status: "confirmed", shopId: to.id, movedFrom: r.shopId });
      break;
    }
    case "pay": {
      const r = resOf(a.resId);
      if (r.cid !== a.cid) fail("내 예약이 아니에요.");
      if (r.status !== "confirmed" || r.bill == null) fail("결제할 식대가 아직 없어요.");
      if (r.paid) break;
      patchRes(r.id, { paid: true, checkedIn: true });
      break;
    }
    case "pledge": {
      const shop = shopOf(a.shopId);
      if (s.phase !== "open") fail("마감 뒤에는 약정을 바꿀 수 없어요.");
      const n = int(a.n, 1, s.shops.length, "가게 수 조건");
      const x = int(a.x, 1, shop.seats, "예약 건수 조건");
      const menu = a.menu === undefined ? shop.menu : text(a.menu, 30) || shop.menu;
      const menuPrice = a.menuPrice === undefined ? shop.menuPrice : int(a.menuPrice, 0, 1000000, "메뉴 가격");
      s = { ...s, shops: s.shops.map((v) => (v.id === shop.id ? { ...v, pledge: { n, x }, menu, menuPrice } : v)) };
      break;
    }
    case "unpledge": {
      const shop = shopOf(a.shopId);
      if (s.phase !== "open") fail("마감 뒤에는 약정을 바꿀 수 없어요.");
      // 약정을 거두면 이 가게의 예약은 미결제로 취소된다
      s = {
        ...s,
        shops: s.shops.map((v) => (v.id === shop.id ? { ...v, pledge: null } : v)),
        reservations: s.reservations.map((r) => (r.shopId === shop.id && r.status === "held" ? { ...r, status: "cancelled" } : r)),
      };
      break;
    }
    case "pickup": {
      const shop = shopOf(a.shopId);
      if (s.phase === "open") fail("마감 뒤에 정할 수 있어요.");
      if (s.confirmedShopIds.includes(shop.id)) fail("연장영업이 확정된 가게예요.");
      s = { ...s, shops: s.shops.map((v) => (v.id === shop.id ? { ...v, pickup: !!a.on } : v)) };
      break;
    }
    case "checkin": {
      const r = resOf(a.resId);
      if (r.shopId !== a.shopId || r.status !== "confirmed") fail("확정된 예약이 아니에요.");
      patchRes(r.id, { checkedIn: true, noShow: false });
      break;
    }
    case "bill": {
      const r = resOf(a.resId);
      if (r.shopId !== a.shopId || r.status !== "confirmed") fail("확정된 예약이 아니에요.");
      if (r.paid) fail("이미 결제된 예약이에요.");
      patchRes(r.id, { bill: int(a.amount, 1000, 2000000, "식대"), checkedIn: true, noShow: false });
      break;
    }
    case "noshow": {
      const r = resOf(a.resId);
      if (r.shopId !== a.shopId || r.status !== "confirmed") fail("확정된 예약이 아니에요.");
      if (r.checkedIn || r.paid) fail("이미 입장한 예약이에요.");
      patchRes(r.id, { noShow: !r.noShow });
      break;
    }
    case "confirmNow": {
      if (s.phase !== "open") fail("이미 마감됐어요.");
      s = confirm(s);
      break;
    }
    case "instant":
      s = { ...s, instant: !!a.on };
      break;
    case "reset":
      return { ...makeState(["start", "almost", "empty"].includes(a.preset) ? a.preset : "start", s.alley), instant: s.instant, updatedAt: now };
    default:
      fail("알 수 없는 요청이에요.");
  }

  // 시연용 즉시 확정: 조건이 맞는 순간 바로 확정하고 예약금을 결제한다
  if (s.phase === "open" && s.instant && computeBundle(s.shops, countByShop(s)).length > 0) s = confirm(s);
  return s;
}
