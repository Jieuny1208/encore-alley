import type { NextRequest } from "next/server";
import { readState, roomId, storeKind } from "@/lib/store";
import { ALLEYS } from "@/lib/seed";
import { adminView, alleySummary, audienceView, guView, myView, ownerView } from "@/lib/views";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const role = q.get("role");
  const room = q.get("room");
  try {
    if (role === "alleys") {
      const ids = Object.keys(ALLEYS);
      const states = await Promise.all(ids.map((id) => readState(id, room)));
      return Response.json({ alleys: ids.map((id, i) => alleySummary(id, states[i])) });
    }
    if (role === "gu") {
      const ids = Object.keys(ALLEYS);
      return Response.json(guView(ids, await Promise.all(ids.map((id) => readState(id, room)))));
    }
    if (role === "my") {
      const ids = Object.keys(ALLEYS);
      return Response.json(myView(ids, await Promise.all(ids.map((id) => readState(id, room))), q.get("cid") ?? ""));
    }
    const s = await readState(q.get("alley"), room);
    if (role === "owner") {
      const v = ownerView(s, q.get("shop") ?? "");
      return v ? Response.json(v) : Response.json({ error: "가게를 찾을 수 없어요." }, { status: 404 });
    }
    // 비공개 조건(N곳/X팀)은 가상 점포만 있는 시연 방에서만 내려 준다. 공용 상태에서는 약정 여부만
    if (role === "admin") return Response.json(adminView(s, storeKind, !!roomId(room)));
    return Response.json(audienceView(s, q.get("cid") ?? ""));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "서버 오류" }, { status: 500 });
  }
}
