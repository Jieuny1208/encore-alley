"use client";
import { useEffect, useRef, useState } from "react";
import { currentAlley, isEmbed } from "@/lib/client";

type Msg = { role: "user" | "assistant"; content: string; ai?: boolean };
const HINTS = ["골목이 안 열리면 환불되나요?", "점주는 얼마를 내나요?", "팝업도 등록할 수 있나요?", "서울시 정책과 어떻게 이어지나요?"];

/** 화면 오른쪽 아래에 떠 있는 안내 도우미. 답은 /api/chat 이 준다. */
export function ChatHelper() {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setShow(!isEmbed()), []);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: question }];
    setMsgs(next);
    setText("");
    setBusy(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ alley: currentAlley(), messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const j = (await r.json()) as { answer?: string; ai?: boolean; error?: string };
      setMsgs([...next, { role: "assistant", content: j.answer ?? j.error ?? "답을 가져오지 못했어요.", ai: !!j.ai }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "연결이 끊겼어요. 잠시 뒤에 다시 물어봐 주세요." }]);
    } finally {
      setBusy(false);
    }
  }

  if (!show) return null;
  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="안내 도우미 열기"
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white shadow-[0_8px_24px_rgba(21,27,48,0.28)] hover:bg-[#232b4a] md:bottom-6 md:right-6"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /><path d="M9 11h.01M12 11h.01M15 11h.01" /></svg>
          무엇이든 물어보세요
        </button>
      )}
      {open && (
        <section
          role="dialog"
          aria-label="안내 도우미"
          className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex max-h-[min(34rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_16px_48px_rgba(21,27,48,0.3)] md:inset-x-auto md:bottom-6 md:right-6 md:w-[23.5rem]"
        >
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
            <div className="min-w-0">
              <p className="text-sm font-bold">앙코르 골목 안내 도우미</p>
              <p className="text-[0.6875rem] text-white/70">서비스 안내용입니다. 답이 틀릴 수 있어요.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="안내 도우미 닫기" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {msgs.length === 0 && (
              <div>
                <p className="text-sm leading-6 text-ink/85">예약, 환불, 점주 조건, 수수료, 팝업 등록, 정책 연계처럼 궁금한 것을 물어보세요.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {HINTS.map((h) => (
                    <button key={h} type="button" onClick={() => ask(h)} className="min-h-9 rounded-full border border-line bg-panel2 px-3 text-left text-xs font-medium text-ink hover:border-glow">{h}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start"}>
                <p className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${m.role === "user" ? "bg-ink text-white" : "border border-line/80 bg-panel2 text-ink"}`}>{m.content}</p>
                {m.role === "assistant" && <span className="mt-1 px-1 text-[0.625rem] text-dim">{m.ai ? "AI가 서비스 자료를 바탕으로 쓴 답" : "미리 준비한 안내"}</span>}
              </div>
            ))}
            {busy && <p className="text-xs text-dim">답을 쓰는 중…</p>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex gap-2 border-t border-line/80 p-3">
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="질문을 적어 주세요" aria-label="질문" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-panel2 px-3 text-sm text-ink placeholder:text-dim focus:border-glow focus:outline-none" />
            <button type="submit" disabled={busy || !text.trim()} className="min-h-11 shrink-0 rounded-xl bg-glow px-4 text-sm font-bold text-[#151b30] disabled:opacity-40">보내기</button>
          </form>
        </section>
      )}
    </>
  );
}
