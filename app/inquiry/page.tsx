"use client";
import { Icon } from "@/components/icons";
import { HaechiCredit, HaechiGuide } from "@/components/haechi";
import { useState } from "react";
import { Btn, Card, Notice, Shell } from "@/components/ui";
import { KINDS, WHO } from "@/lib/inquiry";

const pick = (on: boolean) => `min-h-10 rounded-lg border px-3 text-sm font-medium ${on ? "border-glow bg-glow/15 text-glow2" : "border-line bg-panel text-dim hover:border-dim/60"}`;

export default function InquiryPage() {
  const [kind, setKind] = useState<string>(KINDS[0]);
  const [who, setWho] = useState<string>(WHO[0]);
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/inquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, who, text, contact }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "보내지 못했어요.");
      else {
        setDone(true);
        setText("");
        setContact("");
      }
    } catch {
      setErr("서버에 연결하지 못했어요.");
    }
    setBusy(false);
  };

  return (
    <Shell title="문의·기능 요청" sub="쓰다가 막힌 점, 있었으면 하는 기능을 알려 주세요.">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        {done ? (
          <HaechiGuide pose="basic" height={128} title={<h2 className="text-lg font-extrabold">잘 받았습니다</h2>}>
            <p className="text-sm leading-6 text-dim">보내 주신 내용은 담당자 이지은이 확인합니다. 시연용 서비스라 답변이 늦을 수 있어요.</p>
            <Btn className="mt-4" kind="ghost" onClick={() => setDone(false)}>하나 더 보내기</Btn>
            <HaechiCredit className="mt-3" />
          </HaechiGuide>
        ) : (
          <Card>
            <div className="mb-5 flex items-start gap-3 rounded-xl bg-panel2/70 p-3.5 text-sm leading-6">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-panel text-glow2 ring-1 ring-line"><Icon name="users" /></span>
              <p><b>누가 받나요?</b> 해치 24시 팀의 담당자 이지은이 받아 확인합니다. 보낸 내용은 팀만 볼 수 있는 문의함에 모이고, 다른 이용자에게는 건수만 보입니다. 급한 일은 <a href="mailto:lu3873@gmail.com" className="font-medium underline underline-offset-2">lu3873@gmail.com</a>으로 보내 주세요.</p>
            </div>
            <form
              className="flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <fieldset>
                <legend className="text-sm font-bold">어떤 내용인가요</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pick(kind === k)}>{k}</button>)}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-sm font-bold">어떤 분이신가요</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {WHO.map((k) => <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={pick(who === k)}>{k}</button>)}
                </div>
              </fieldset>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">내용</span>
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={1000} required placeholder={kind === "기능 요청" ? "예: 예약한 가게까지 가는 길을 보여 주면 좋겠어요." : kind === "오류 신고" ? "예: 예약하기를 눌렀는데 화면이 넘어가지 않아요." : "예: 골목이 안 열리면 내 예약은 어떻게 되나요?"} className="rounded-xl border border-line bg-panel2/60 p-3 leading-6 outline-none focus:border-glow" />
                <span className="self-end text-xs text-dim tabular-nums">{text.length} / 1,000</span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">연락처 <span className="font-normal text-dim">(선택)</span></span>
                <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={100} placeholder="답변을 받을 이메일이나 전화번호" className="min-h-11 rounded-xl border border-line bg-panel2/60 px-3 outline-none focus:border-glow" />
                <span className="text-xs leading-5 text-dim">답변이 필요할 때만 적어 주세요. 적은 연락처는 답변에만 쓰고 화면에 공개하지 않습니다.</span>
              </label>
              <Notice text={err} />
              <Btn type="submit" disabled={busy || text.trim().length < 5}>{busy ? "보내는 중…" : "보내기"}</Btn>
            </form>
          </Card>
        )}
        <p className="text-center text-xs leading-5 text-dim">시연용 서비스입니다. 주민등록번호, 카드번호 같은 민감한 정보는 적지 마세요.</p>
      </div>
    </Shell>
  );
}
