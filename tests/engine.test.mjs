import test from "node:test";
import assert from "node:assert/strict";
import {
  computeBundle, needForSize, recommend, relaxOptions, confirm, countByShop, netIncome, breakEvenTeams, perkOf, PERKS, incomeBoth, FLOOR_TICKET, CARD,
} from "../lib/engine.ts";
import { josa } from "../lib/josa.ts";

const shop = (id, n, x, seats = 6) => ({ id, name: id, kind: "", seats, menu: "", menuPrice: 0, pledge: n ? { n, x } : null, pickup: false });
const res = (id, shopId, status = "held") => ({ id, shopId, cid: "c", nick: "n", party: 2, status, at: 0, lit: 0, checkedIn: false, noShow: false, bill: null, paid: false, movedFrom: null });
const st = (shops, reservations) => ({ phase: "open", instant: false, shops, reservations, confirmedShopIds: [], seq: 0, updatedAt: 0 });

test("예약이 문턱 X를 못 넘은 점포는 후보가 아니다", () => {
  const shops = [shop("a", 1, 2)];
  assert.deepEqual(computeBundle(shops, { a: 1 }), []);
  assert.deepEqual(computeBundle(shops, { a: 2 }), ["a"]);
});

test("k번째 문턱이 k 이하인 최대 k곳을 확정한다", () => {
  const shops = [shop("a", 2, 1), shop("b", 2, 1), shop("c", 3, 1), shop("d", 5, 1)];
  const all = { a: 1, b: 1, c: 1, d: 1 };
  assert.deepEqual(computeBundle(shops, all), ["a", "b", "c"]); // d는 5곳이 필요해 빠진다
  assert.deepEqual(computeBundle(shops, { a: 1, b: 0, c: 1, d: 1 }), []); // 2곳이 안 모이면 아무도 안 연다
});

test("문턱이 높은 점포가 끼어도 뒤쪽에서 성립하면 모두 확정", () => {
  const shops = [shop("a", 3, 1), shop("b", 3, 1), shop("c", 3, 1)];
  assert.deepEqual(computeBundle(shops, { a: 1, b: 1, c: 1 }), ["a", "b", "c"]);
  assert.deepEqual(computeBundle(shops, { a: 1, b: 1, c: 0 }), []);
});

test("약정하지 않은 점포는 예약이 있어도 묶음에 들어가지 않는다", () => {
  assert.deepEqual(computeBundle([shop("a", 0, 0), shop("b", 1, 1)], { a: 5, b: 1 }), ["b"]);
});

test("점등 게이지: 가장 적은 추가 예약으로 성립하는 묶음", () => {
  const shops = [shop("a", 2, 2), shop("b", 2, 2), shop("c", 3, 1)];
  const n = needForSize(shops, { a: 1, b: 0, c: 0 });
  assert.equal(n.need, 3);
  assert.deepEqual(n.target, ["a", "b"]);
  assert.equal(n.have, 1);
  assert.equal(n.total, 4);
  assert.equal(needForSize(shops, { a: 2, b: 2, c: 0 }).need, 0);
});

test("점등 게이지: 좌석보다 큰 문턱은 계산에서 뺀다", () => {
  const shops = [shop("a", 1, 9, 3)];
  assert.equal(needForSize(shops, { a: 0 }).need, Infinity);
});

test("게이지가 0이면 실제로 묶음이 성립한다 (무작위 검증)", () => {
  let seed = 7;
  const rnd = (m) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) % m);
  for (let t = 0; t < 400; t++) {
    const shops = Array.from({ length: 1 + rnd(6) }, (_, i) => shop("s" + i, rnd(5), 1 + rnd(3), 4));
    const counts = Object.fromEntries(shops.map((s) => [s.id, rnd(4)]));
    const n = needForSize(shops, counts);
    const b = computeBundle(shops, counts);
    assert.equal(n.need === 0, b.length > 0, JSON.stringify({ shops, counts }));
    if (n.need !== Infinity && n.need > 0) {
      // 목표 묶음에 필요한 만큼 채우면 반드시 켜진다
      const filled = { ...counts };
      for (const id of n.target) filled[id] = Math.max(filled[id], shops.find((s) => s.id === id).pledge.x);
      assert.ok(computeBundle(shops, filled).length > 0);
      // 그보다 1건 적게는 어떤 방법으로도 켤 수 없다 (전수 탐색)
      const ids = shops.map((s) => s.id);
      const tryAdd = (left, i, c) => {
        if (computeBundle(shops, c).length > 0) return true;
        if (left === 0 || i >= ids.length) return false;
        for (let add = 0; add <= left; add++) {
          if (tryAdd(left - add, i + 1, { ...c, [ids[i]]: c[ids[i]] + add })) return true;
        }
        return false;
      };
      assert.equal(tryAdd(n.need - 1, 0, counts), false, JSON.stringify({ shops, counts, n }));
    }
  }
});

test("점화 추천: 예약 1건으로 묶음이 커지는 가게를 위에", () => {
  const shops = [shop("a", 2, 2), shop("b", 2, 2), shop("c", 3, 1), shop("d", 2, 3)];
  const r = recommend(shops, { a: 2, b: 1, c: 1, d: 0 });
  assert.equal(r[0].shopId, "b");
  assert.equal(r[0].grows, 3); // b가 차면 a, b, c 세 곳이 한꺼번에 켜진다
});

test("점화 추천: 바로 켜지지 않으면 가장 가까운 묶음의 가게만 고른다", () => {
  const shops = [shop("a", 2, 2), shop("b", 2, 2), shop("c", 3, 1), shop("d", 3, 2)];
  const r = recommend(shops, { a: 1, b: 0, c: 1, d: 0 });
  assert.deepEqual(r.map((v) => v.shopId).sort(), ["a", "b"]);
  assert.ok(r.every((v) => v.grows === 0 && v.closer));
});

test("점화 추천: 자리가 없는 가게는 추천하지 않는다", () => {
  const shops = [shop("a", 1, 2, 1)];
  assert.deepEqual(recommend(shops, { a: 1 }), []);
});

test("문턱 완화 제안: 1 낮추면 성립하는 점주에게만", () => {
  const shops = [shop("a", 2, 1), shop("b", 3, 1), shop("c", 2, 3)];
  const counts = { a: 1, b: 1, c: 1 };
  assert.deepEqual(relaxOptions(shops, counts, "b"), [{ field: "n", to: 2 }]);
  assert.deepEqual(relaxOptions(shops, counts, "c"), []); // 1 낮춰도 예약이 모자라다
  const shops2 = [shop("a", 2, 1), shop("b", 2, 2)];
  assert.deepEqual(relaxOptions(shops2, { a: 1, b: 1 }, "b"), [{ field: "x", to: 1 }]);
  assert.deepEqual(relaxOptions([shop("a", 1, 1)], { a: 1 }, "a"), []); // 이미 묶음 안
});

test("확정: 묶음 점포 예약은 결제, 빠진 점포 예약은 옮길지 묻는다", () => {
  const s = st([shop("a", 2, 1), shop("b", 2, 1), shop("c", 4, 1)], [res("1", "a"), res("2", "b"), res("3", "c")]);
  const out = confirm(s);
  assert.equal(out.phase, "confirmed");
  assert.deepEqual(out.confirmedShopIds, ["a", "b"]);
  assert.deepEqual(out.reservations.map((r) => r.status), ["confirmed", "confirmed", "needs_move"]);
  assert.equal(confirm(out), out); // 두 번 확정되지 않는다
});

test("확정: 조건이 안 맞으면 자동 취소", () => {
  const out = confirm(st([shop("a", 2, 1), shop("b", 2, 1)], [res("1", "a")]));
  assert.equal(out.phase, "failed");
  assert.deepEqual(out.reservations.map((r) => r.status), ["cancelled"]);
});

test("취소된 예약은 건수에 넣지 않는다", () => {
  const s = st([shop("a", 1, 1)], [res("1", "a", "cancelled"), res("2", "a", "needs_move"), res("3", "a")]);
  assert.equal(countByShop(s).a, 1);
});

test("손익 카드는 기획안 수치와 같다", () => {
  assert.equal(Math.round(netIncome(2) / 1000), 57); // 예약 2팀 +5.7만 원 (수수료 5%)
  assert.equal(netIncome(0), -46000); // 손님 없으면 -4.6만 원
  assert.equal(breakEvenTeams(), 1);
});

test("티켓 인증 혜택: 가게가 고른 값이 먼저이고, 고른 적 없는 가상 점포는 약정한 곳만 예시로 채운다", () => {
  assert.equal(perkOf({ ...shop("a", 1, 1), perk: PERKS[2] }), PERKS[2]);
  assert.equal(perkOf({ ...shop("a", 1, 1), perk: "" }), ""); // '혜택 없음'을 고르면 비어 있다
  assert.equal(perkOf({ ...shop("a", 1, 1), kind: "주점" }), PERKS[0]);
  assert.equal(perkOf(shop("a", 0, 0)), ""); // 약정 전에는 혜택이 없다
});

test("확정 근거: 확정되던 순간의 가게별 예약 팀 수를 남긴다 (그 뒤 취소로 바뀌지 않는다)", () => {
  const s = st([shop("a", 2, 2), shop("b", 2, 1), shop("c", 4, 1)], [res("1", "a"), res("2", "a"), res("3", "b"), res("4", "c")]);
  const out = confirm(s);
  assert.deepEqual(out.confirmedCounts, { a: 2, b: 1 });
  // 확정 뒤 한 건이 취소돼도 확정 때 값은 그대로다
  const after = { ...out, reservations: out.reservations.map((r) => (r.id === "1" ? { ...r, status: "cancelled", late: true } : r)) };
  assert.equal(countByShop(after).a, 1);
  assert.equal(after.confirmedCounts.a, 2);
  assert.equal(confirm(st([shop("a", 2, 1)], [res("1", "a")])).confirmedCounts, undefined); // 무산이면 남기지 않는다
});

test("손익의 두 기준: 메뉴만 주문(가장 적은 값)과 상권 평균을 함께 낸다", () => {
  const two = incomeBoth(2);
  assert.equal(two.area, netIncome(2)); // 홈·사업 모델의 +5.7만 원
  assert.equal(two.floor, netIncome(2, { ...CARD, ticket: FLOOR_TICKET }));
  assert.equal(two.floor, 2000); // 한식 4만 원 세트 2팀 +0.2만 원
  assert.equal(incomeBoth(2, 26000).floor, -14800); // 카페 2.6만 원 세트 2팀 -1.5만 원
  assert.ok(two.floor < two.area);
});

test("조사: 받침에 맞춰 붙인다", () => {
  assert.equal(josa("다락", "을/를"), "다락을");
  assert.equal(josa("가게", "을/를"), "가게를");
  assert.equal(josa("서울", "으로/로"), "서울로");
  assert.equal(josa("다락", "으로/로"), "다락으로");
  assert.equal(josa("이도곰탕 광화문직영점", "은/는"), "이도곰탕 광화문직영점은");
});
