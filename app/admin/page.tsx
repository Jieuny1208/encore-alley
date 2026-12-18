"use client";
import { useState } from "react";
import { Btn, Card, Notice, Shell, Tag } from "@/components/ui";
import type { Inquiry } from "@/lib/inquiry";
import { ALLEYS } from "@/lib/seed";
import type { UserEvent } from "@/lib/userEvents";

const KINDS = ["전체", "참여 신청", "문의", "기능 요청", "오류 신고"] as const;
const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** 관리자 페이지: 팀원만 본다. 문의·참여 신청·행사 등록 신청을 한곳에서 처리한다. 암호는 이 탭의 메모리에만 두고 저장하지 않는다. */
export default function Admin() {
  const [key, setKey] = useState("");
  const [items, setItems] = useState<Inquiry[] | null>(null);
  const [events, setEvents] = useState<UserEvent[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("전체");

  const load = async (publish?: { id: string; on: boolean }, removeEvent?: string) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/inquiry/inbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, ...(publish ? { publish } : {}), ...(removeEvent ? { removeEvent } : {}) }) });
      const j = (await r.json()) as { items?: Inquiry[]; events?: UserEvent[]; error?: string };
      if (!r.ok || !j.items) setErr(j.error ?? "불러오지 못했습니다.");
      else {
        setItems(j.items);
        setEvents(j.events ?? []);
      }
    } catch {
      setErr("연결하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const list = (items ?? []).filter((i) => kind === "전체" || i.kind === kind);
  return (
    <Shell title="관리자 페이지" sub="해치 24시 팀원 전용 · 문의, 골목 참여 신청, 팝업·공연 등록 신청을 한곳에서 봅니다.">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        {!items ? (
          <Card>
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); load(); }}>
              <label className="flex flex-col gap-2 text-sm">
                <span className="font-bold">관리자 암호</span>
                <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} className="min-h-12 rounded-xl border border-line bg-panel px-3 text-base" />
                <span className="text-xs leading-5 text-dim">암호는 팀 안에서만 공유합니다. 팀원 누구나 같은 암호로 들어와 문의와 등록 신청을 볼 수 있습니다.</span>
              </label>
              <Notice text={err} />
              <Btn type="submit" disabled={busy || key.length === 0}>{busy ? "확인하는 중…" : "관리자 페이지 열기"}</Btn>
            </form>
          </Card>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line/80 bg-line/80 sm:grid-cols-4">
              {[
                ["문의·요청", items.filter((i) => i.kind !== "참여 신청").length],
                ["골목 참여 신청", items.filter((i) => i.kind === "참여 신청").length],
                ["게시 기다리는 행사", events.filter((e) => !e.approved).length],
                ["게시 중인 행사", events.filter((e) => e.approved).length],
              ].map(([k, v]) => (
                <div key={k} className="bg-panel p-4">
                  <dt className="text-xs font-medium text-dim">{k}</dt>
                  <dd className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight">{v}<span className="ml-0.5 text-sm font-medium text-dim">건</span></dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label="구분 고르기" className="flex flex-wrap gap-2">
                {KINDS.map((k) => {
                  const n = k === "전체" ? items.length : items.filter((i) => i.kind === k).length;
                  return (
                    <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm ${kind === k ? "border-ink bg-ink font-bold text-white" : "border-line bg-panel text-dim hover:text-ink"}`}>
                      {k} <span className="tabular-nums opacity-70">{n}</span>
                    </button>
                  );
                })}
              </div>
              <Btn kind="ghost" onClick={() => load()} disabled={busy}>{busy ? "불러오는 중…" : "새로 고침"}</Btn>
            </div>
            <Notice text={err} />
            {events.length > 0 && (
              <Card>
                <h2 className="text-sm font-bold">팝업·소규모 공연 등록 신청 <span className="font-normal text-dim">{events.length}건 · 게시해야 화면에 나옵니다</span></h2>
                <ul className="mt-3 flex flex-col divide-y divide-line/70">
                  {events.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 text-sm">
                        <p className="font-bold"><Tag>{e.kind}</Tag> <span className="ml-1 break-words">{e.title}</span></p>
                        <p className="mt-1 break-words text-xs leading-5 text-dim">{ALLEYS[e.alley]?.name ?? e.alley} · {e.place} · {e.date} {e.time}{e.link ? ` · ${e.link}` : ""}<br />연락처 {e.contact}</p>
                      </div>
                      <div className="flex gap-2">
                        <Btn kind={e.approved ? "ghost" : "main"} disabled={busy} onClick={() => load({ id: e.id, on: !e.approved })}>{e.approved ? "게시 내리기" : "게시하기"}</Btn>
                        {!e.approved && <Btn kind="ghost" disabled={busy} onClick={() => load(undefined, e.id)}>지우기</Btn>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {list.length === 0 ? (
              <Card><p className="py-6 text-center text-sm text-dim">아직 들어온 내용이 없습니다.</p></Card>
            ) : (
              <ul className="flex flex-col gap-3">
                {list.map((i) => (
                  <li key={i.id}>
                    <Card>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-dim">
                        <Tag tone={i.kind === "오류 신고" ? "bad" : i.kind === "참여 신청" ? "ok" : i.kind === "기능 요청" ? "glow" : "dim"}>{i.kind}</Tag>
                        <Tag>{i.who}</Tag>
                        <span className="ml-auto tabular-nums">{when(i.at)}</span>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap break-words text-[0.9375rem] leading-7">{i.text}</p>
                      {i.contact && <p className="mt-3 border-t border-line/70 pt-3 text-sm"><span className="mr-2 text-dim">연락처</span><span className="font-medium">{i.contact}</span></p>}
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
