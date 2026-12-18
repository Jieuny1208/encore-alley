import {
  computeBundle, confirm, countByShop, PERKS, recommend, type Reservation, type State,
} from "./engine";
import { makeState, type Preset } from "./seed";
import { josa } from "./josa";

export type Action =
  | { type: "reserve"; cid: string; nick: string; shopId: string; party: number; ticket?: boolean }
  | { type: "cancel"; cid: string; resId: string }
  // 예약한 뒤 인원 바꾸기 (확정 전에만)
  | { type: "party"; cid: string; resId: string; party: number }
  | { type: "move"; cid: string; resId: string; shopId: string }
  | { type: "pay"; cid: string; resId: string }
  | { type: "pledge"; shopId: string; n: number; x: number; menu?: string; menuPrice?: number; perk?: string }
  | { type: "unpledge"; shopId: string }
  | { type: "pickup"; shopId: string; on: boolean }
  | { type: "checkin"; shopId: string; resId: string }
  | { type: "bill"; shopId: string; resId: string; amount: number }
  | { type: "noshow"; shopId: string; resId: string }
  | { type: "confirmNow" }
  | { type: "instant"; on: boolean }
  | { type: "reset"; preset: Preset; instant?: boolean }
  // 시연용: 가상 관객 1팀을 넣는다 (가게를 안 고르면 점화 추천 가게로)
  | { type: "ghost"; shopId?: string }
  // 시연용: 공연 시작 시각으로 넘긴다. 이때부터 확정 예약은 취소할 수 없다
  | { type: "startShow" }
  // 시연용: 영업 종료(24시). 오지 않은 확정 예약을 미방문으로 넘긴다. one 이면 한 건만
  | { type: "endNight"; one?: boolean };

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
      if (s.closed) fail("오늘 밤 영업이 끝나 예약을 받지 않아요.");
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
        at: now, lit: 0, checkedIn: false, noShow: false, bill: null, paid: false, movedFrom: null, ticket: a.ticket === true,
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
      if (r.status === "cancelled") break;
      // 확정된 예약은 공연이 시작되기 전까지만 취소할 수 있다. 취소하면 자리는 다시 열린다
      if (r.status === "confirmed") {
        if (r.checkedIn || r.bill != null) fail("이미 가게에 도착한 예약이에요.");
        if (r.noShow) fail("이미 미방문으로 처리된 예약이에요.");
        if (s.started || s.closed) fail("공연이 시작된 뒤에는 취소할 수 없어요. 못 오시면 가게에 꼭 알려 주세요.");
      }
      patchRes(r.id, { status: "cancelled", late: r.status === "confirmed" });
      break;
    }
    case "party": {
      const r = resOf(a.resId);
      if (r.cid !== a.cid) fail("내 예약이 아니에요.");
      // 확정된 뒤에도 가게에 도착하기 전까지는 바꿀 수 있다 (자리는 팀 단위라 묶음 계산은 그대로)
      if (r.status !== "held" && r.status !== "confirmed") fail("인원을 바꿀 수 없는 예약이에요.");
      if (r.checkedIn || r.bill != null || r.noShow) fail("가게에 도착한 뒤에는 인원을 바꿀 수 없어요. 가게에 직접 말씀해 주세요.");
      patchRes(r.id, { party: int(a.party, 1, 8, "인원") });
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
      const perk = a.perk === undefined ? shop.perk : (PERKS as readonly string[]).includes(String(a.perk)) ? String(a.perk) : "";
      s = { ...s, shops: s.shops.map((v) => (v.id === shop.id ? { ...v, pledge: { n, x }, menu, menuPrice, perk } : v)) };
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
      if (s.closed) fail("영업이 끝난 뒤에는 입장을 확인할 수 없어요.");
      patchRes(r.id, { checkedIn: true, noShow: false });
      break;
    }
    case "bill": {
      const r = resOf(a.resId);
      if (r.shopId !== a.shopId || r.status !== "confirmed") fail("확정된 예약이 아니에요.");
      if (r.paid) fail("이미 결제된 예약이에요.");
      if (!r.checkedIn) fail("입장을 확인한 뒤에 식대를 청구할 수 있어요.");
      patchRes(r.id, { bill: int(a.amount, 1000, 2000000, "식대") });
      break;
    }
    case "noshow": {
      const r = resOf(a.resId);
      if (r.shopId !== a.shopId || r.status !== "confirmed") fail("확정된 예약이 아니에요.");
      if (r.checkedIn || r.paid) fail("이미 입장한 예약이에요.");
      if (s.closed) fail("영업이 끝난 뒤에는 미방문 기록을 바꿀 수 없어요.");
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
      return { ...makeState(["start", "almost", "empty"].includes(a.preset) ? a.preset : "start", s.alley), instant: typeof a.instant === "boolean" ? a.instant : s.instant, updatedAt: now };
    case "ghost": {
      if (s.phase === "failed") fail("이번 공연은 연장영업이 성사되지 않았어요.");
      if (s.closed) fail("영업이 끝난 뒤에는 가상 관객을 넣을 수 없어요. 「확정 직전」이나 「처음부터」로 다시 시작해 주세요.");
      const counts = countByShop(s);
      const free = (id: string) => shopOf(id).seats - (counts[id] ?? 0) > 0;
      const target = a.shopId
        ? shopOf(a.shopId).id
        : s.phase === "open"
          ? (recommend(s.shops, counts)[0]?.shopId ?? s.shops.find((v) => v.pledge && free(v.id))?.id)
          : s.confirmedShopIds.find(free);
      if (!target) fail("가상 관객을 넣을 가게가 없어요.");
      const n = s.reservations.filter((r) => r.cid.startsWith("ghost-")).length + 1;
      return apply(s, { type: "reserve", cid: `ghost-${s.seq + 1}`, nick: `가상 관객 ${n}`, shopId: target!, party: 2 }, now);
    }
    case "startShow": {
      if (s.phase !== "confirmed") fail("골목이 확정된 뒤에 쓸 수 있어요.");
      s = { ...s, started: true };
      break;
    }
    case "endNight": {
      if (s.phase !== "confirmed") fail("골목이 확정된 뒤에 쓸 수 있어요.");
      if (s.closed) fail("이미 영업이 끝났어요.");
      const left = s.reservations.filter((r) => r.status === "confirmed" && !r.checkedIn && !r.paid && !r.noShow);
      if (a.one && left.length === 0) fail("미방문으로 넘길 예약이 없어요.");
      if (a.one) {
        const id = left[0].id;
        s = { ...s, reservations: s.reservations.map((r) => (r.id === id ? { ...r, noShow: true } : r)) };
        break;
      }
      // 시연에서 미리 넣어 둔 가상 관객(씨앗·가상 관객 버튼)은 다녀간 것으로 정산한다: 앙코르 메뉴 가격으로 식대를 치른다.
      // 사람이 직접 한 예약만 「오지 않았으면 미방문」이 된다. (가상 관객까지 전부 미방문이 되면 이행률과 매출이 0으로 보인다)
      const virtual = (r: Reservation) => r.cid === "seed" || r.cid.startsWith("ghost-");
      const ids = new Set(left.map((r) => r.id));
      s = {
        ...s, closed: true,
        reservations: s.reservations.map((r) => {
          if (r.status !== "confirmed" || r.noShow) return r;
          if (virtual(r) && !r.paid) return { ...r, checkedIn: true, bill: r.bill ?? shopOf(r.shopId).menuPrice, paid: true };
          return ids.has(r.id) ? { ...r, noShow: true } : r;
        }),
      };
      break;
    }
    default:
      fail("알 수 없는 요청이에요.");
  }

  // 시연용 즉시 확정: 조건이 맞는 순간 바로 확정한다
  if (s.phase === "open" && s.instant && computeBundle(s.shops, countByShop(s)).length > 0) s = confirm(s);
  return s;
}

/** 방금 한 조작을 한 줄 기록으로. 확정·무산처럼 골목 상태가 바뀌면 그 근거도 함께 적는다 */
export function describe(prev: State, next: State, a: Action): string[] {
  const name = (id?: string) => next.shops.find((v) => v.id === id)?.name ?? "가게";
  const res = (id: string) => next.reservations.find((r) => r.id === id) ?? prev.reservations.find((r) => r.id === id);
  const out: string[] = [];
  switch (a.type) {
    case "reserve": out.push(`${a.nick || "관객"} · ${name(a.shopId)} ${a.party}명 예약`); break;
    case "ghost": { const r = next.reservations[next.reservations.length - 1]; if (r) out.push(`${r.nick} · ${name(r.shopId)} ${r.party}명 예약`); break; }
    case "cancel": out.push(prev.reservations.find((r) => r.id === a.resId)?.status === "confirmed" ? `${name(res(a.resId)?.shopId)} · 확정 예약 1건 취소(공연 시작 전) · 자리 다시 열림` : "예약 1건 취소"); break;
    case "startShow": out.push("공연 시작 · 이제 확정 예약은 취소할 수 없음"); break;
    case "party": out.push(`예약 인원을 ${a.party}명으로 변경`); break;
    case "move": out.push(`예약을 ${josa(name(a.shopId), "으로/로")} 옮김`); break;
    case "pledge": out.push(`${name(a.shopId)} 약정 · 조건 변경`); break;
    case "unpledge": out.push(`${name(a.shopId)} 약정 철회`); break;
    case "pickup": out.push(`${name(a.shopId)} 포장 픽업 ${a.on ? "참여" : "해제"}`); break;
    case "checkin": out.push(`${name(a.shopId)} · ${res(a.resId)?.nick ?? "관객"} 입장 확인`); break;
    case "bill": out.push(`${name(a.shopId)} · 식대 ${a.amount.toLocaleString("ko-KR")}원 청구`); break;
    case "pay": out.push("관객이 식대 결제"); break;
    case "noshow": out.push(`${name(a.shopId)} · 미방문 처리`); break;
    case "endNight": {
      if (a.one) { out.push("노쇼 1건 발생 · 계정에 기록"); break; }
      const was = new Map(prev.reservations.map((r) => [r.id, r]));
      const came = next.reservations.filter((r) => r.paid && !was.get(r.id)?.paid).length;
      const missed = next.reservations.filter((r) => r.noShow && !was.get(r.id)?.noShow).length;
      out.push(`영업 종료(24시) · 가상 관객 ${came}팀은 다녀간 것으로 정산(시연용 가정) · 오지 않은 예약 ${missed}건은 미방문 기록`);
      break;
    }
    case "instant": out.push(`즉시 확정 ${a.on ? "켬" : "끔"}`); break;
    case "confirmNow": out.push("마감 시각으로 넘김"); break;
    case "reset": return ["시연 상태 초기화"];
  }
  if (prev.phase === "open" && next.phase === "confirmed") {
    const c = countByShop(next);
    const lit = next.confirmedShopIds;
    out.push(`확정 · 가게 ${lit.length}곳: ${lit.map((id) => `${name(id)} ${c[id] ?? 0}팀`).join(", ")} — 각 가게의 「함께 여는 가게 수」와 「예약 팀 수」 조건이 모두 맞음`);
  }
  if (prev.phase === "open" && next.phase === "failed") out.push("무산 · 조건이 맞는 가게 묶음이 없어 예약 전부 자동 취소 (결제 0원)");
  return out;
}
