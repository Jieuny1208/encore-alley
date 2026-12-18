"use client";
import { useState } from "react";
import { Btn, Card, Notice, Shell, Tag } from "@/components/ui";
import type { Inquiry } from "@/lib/inquiry";

const KINDS = ["전체", "참여 신청", "문의", "기능 요청", "오류 신고"] as const;
const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** 문의함: 팀 운영자만 본다. 암호는 이 탭의 메모리에만 두고 저장하지 않는다. */
export default function Inbox() {
  const [key, setKey] = useState("");
  const [items, setItems] = useState<Inquiry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("전체");

  const load = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/inquiry/inbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
      const j = (await r.json()) as { items?: Inquiry[]; error?: string };
      if (!r.ok || !j.items) setErr(j.error ?? "불러오지 못했습니다.");
      else setItems(j.items);
    } catch {
      setErr("연결하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const list = (items ?? []).filter((i) => kind === "전체" || i.kind === kind);
  return (
    <Shell title="문의함" sub="해치 24시 팀 운영자용 · 보낸 문의와 기능 요청을 모아 봅니다.">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        {!items ? (
          <Card>
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); load(); }}>
              <label className="flex flex-col gap-2 text-sm">
                <span className="font-bold">운영자 암호</span>
                <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} className="min-h-12 rounded-xl border border-line bg-panel px-3 text-base" />
                <span className="text-xs leading-5 text-dim">암호는 팀 안에서만 공유합니다. 이 화면은 메뉴에 나오지 않습니다.</span>
              </label>
              <Notice text={err} />
              <Btn type="submit" disabled={busy || key.length === 0}>{busy ? "확인하는 중…" : "문의함 열기"}</Btn>
            </form>
          </Card>
        ) : (
          <>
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
              <Btn kind="ghost" onClick={load} disabled={busy}>{busy ? "불러오는 중…" : "새로 고침"}</Btn>
            </div>
            <Notice text={err} />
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
