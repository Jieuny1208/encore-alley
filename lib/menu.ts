import type { Shop } from "./engine";
import { REAL_MENUS } from "./realMenus";

export type MenuItem = { name: string; price: number; main?: boolean };

/**
 * 가게 메뉴판.
 * 맨 위는 앙코르 세트: 예약 손님에게 내는 세트로, 사장님이 정하는 값이다(가게가 아직 정한 적이 없으므로 시연용 가정).
 * 그 아래는 지도 서비스에 공개된 그 가게의 실제 메뉴와 가격이다. 공개된 메뉴가 없는 가게는 지어내지 않고 비워 둔다.
 */
export function menuBoard(shop: Pick<Shop, "name" | "menu" | "menuPrice">, alley: string): MenuItem[] {
  const real = REAL_MENUS[alley]?.[shop.name] ?? [];
  return [
    { name: shop.menu, price: shop.menuPrice, main: true },
    ...real.filter(([name]) => name !== shop.menu).map(([name, price]) => ({ name, price })),
  ];
}
