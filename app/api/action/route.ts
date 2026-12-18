import { dispatch } from "@/lib/store";
import { ActionError, type Action } from "@/lib/actions";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Action & { alley?: string; room?: string };
  try {
    body = (await req.json()) as Action & { alley?: string; room?: string };
  } catch {
    return Response.json({ error: "요청 형식이 올바르지 않아요." }, { status: 400 });
  }
  try {
    const s = await dispatch(body, body.alley, body.room);
    return Response.json({ ok: true, phase: s.phase });
  } catch (e) {
    if (e instanceof ActionError) return Response.json({ error: e.message }, { status: 400 });
    return Response.json({ error: e instanceof Error ? e.message : "서버 오류" }, { status: 500 });
  }
}
