"use client";
import Link from "next/link";
import { useState } from "react";
import { HaechiCredit, HaechiGuide } from "@/components/haechi";
import { Icon } from "@/components/icons";
import { Btn, Card, Notice, Shell } from "@/components/ui";
import { JOIN } from "@/lib/inquiry";

const ROLES = [
  { t: "상인회", who: "자치구·상인회" },
  { t: "점주 대표", who: "사장님" },
  { t: "자치구 담당", who: "자치구·상인회" },
  { t: "기타", who: "기타" },
] as const;
const CLOSE = ["21시 이전", "21~22시", "22~23시", "23시 이후", "가게마다 다름"] as const;
const pick = (on: boolean) => `min-h-10 rounded-lg border px-3 text-sm font-medium ${on ? "border-glow bg-glow/15 text-glow2" : "border-line bg-panel text-dim hover:border-dim/60"}`;
const field = "min-h-11 rounded-xl border border-line bg-panel2/60 px-3 outline-none focus:border-glow";

const steps = [
  { t: "골목 단위로 신청", d: "상인회나 대표 점주 한 분이 골목 전체를 대신해 신청합니다. 가게마다 따로 가입하지 않습니다." },
  { t: "영업시간 조사", d: "팀이 골목 가게들이 실제로 몇 시에 닫는지, 주변 공연이 몇 시에 끝나는지 확인합니다." },
  { t: "첫 밤 시범 운영", d: "점주가 「몇 팀 모이면 열게요」를 정하고, 공연 하나를 골라 한 번 열어 봅니다." },
];

export default function JoinPage() {
  const [role, setRole] = useState(0);
  const [alley, setAlley] = useState("");
  const [shops, setShops] = useState("");
  const [venue, setVenue] = useState("");
  const [close, setClose] = useState<string>(CLOSE[1]);
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const ok = alley.trim().length >= 2 && Number(shops) >= 1 && contact.trim().length >= 5;
  const send = async () => {
    setBusy(true);
    setErr(null);
    const text = [
      `신청 주체: ${ROLES[role].t}`,
      `골목: ${alley.trim()}`,
      `참여 예상 점포: 약 ${Number(shops)}곳`,
      `가까운 공연장·행사장: ${venue.trim() || "적지 않음"}`,
      `지금 문 닫는 시각: ${close}`,
      ...(note.trim() ? [`하고 싶은 말: ${note.trim()}`] : []),
    ].join("\n");
    try {
      const r = await fetch("/api/inquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: JOIN, who: ROLES[role].who, text, contact }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "보내지 못했어요.");
      else setDone(true);
    } catch {
      setErr("서버에 연결하지 못했어요.");
    }
    setBusy(false);
  };

  return (
    <Shell title="우리 골목도 신청하기" sub="상인회·대표 점주·자치구가 골목 단위로 참여를 신청합니다.">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        {done ? (
          <HaechiGuide pose="idea" height={128} title={<h2 className="text-lg font-extrabold">신청을 받았습니다</h2>}>
            <p className="text-sm leading-6 text-dim">담당자 이지은이 확인한 뒤 적어 주신 연락처로 연락드립니다. 지금은 2027년 시범을 준비하는 단계라, 신청하신 골목은 확대 후보 목록에 올려 두고 순서대로 영업시간 조사를 시작합니다.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/map" className="inline-flex min-h-11 items-center rounded-xl bg-glow px-4 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">지금 골목들 보기</Link>
              <Link href="/owner" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-panel px-4 text-sm font-medium hover:border-dim/60">사장님 화면 미리 보기</Link>
            </div>
            <HaechiCredit className="mt-3" />
          </HaechiGuide>
        ) : (
          <>
            <ol className="grid gap-3 sm:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.t} className="flex gap-3 rounded-2xl border border-line/80 bg-panel p-4 sm:block">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-extrabold text-white">{i + 1}</span>
                  <div>
                    <h2 className="text-sm font-bold sm:mt-3">{s.t}</h2>
                    <p className="mt-1 text-xs leading-5 text-dim">{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Card>
              <div className="mb-5 flex items-start gap-3 rounded-xl bg-panel2/70 p-3.5 text-sm leading-6">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-panel text-glow2 ring-1 ring-line"><Icon name="users" /></span>
                <p><b>비용이 드나요?</b> 신청과 시범 운영에는 비용이 없습니다. 수수료는 골목이 확정되어 실제로 결제된 예약 식대에서만 나옵니다(최대 5%, 가정). 조건이 안 맞아 열지 않은 밤에는 내는 돈이 없습니다.</p>
              </div>
              <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
                <fieldset>
                  <legend className="text-sm font-bold">어떤 자격으로 신청하시나요</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ROLES.map((r, i) => <button key={r.t} type="button" aria-pressed={role === i} onClick={() => setRole(i)} className={pick(role === i)}>{r.t}</button>)}
                  </div>
                </fieldset>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-bold">골목 이름과 위치</span>
                  <input value={alley} onChange={(e) => setAlley(e.target.value)} maxLength={80} required placeholder="예: 대학로 소나무길 (종로구 동숭동)" className={field} />
                </label>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-bold">참여할 것 같은 점포 수</span>
                    <input value={shops} onChange={(e) => setShops(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" required placeholder="예: 12" className={field} />
                    <span className="text-xs text-dim">어림수로 적어 주세요.</span>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-bold">가까운 공연장·행사장 <span className="font-normal text-dim">(선택)</span></span>
                    <input value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={80} placeholder="예: 아르코예술극장" className={field} />
                  </label>
                </div>
                <fieldset>
                  <legend className="text-sm font-bold">지금은 보통 몇 시에 닫나요</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {CLOSE.map((c) => <button key={c} type="button" aria-pressed={close === c} onClick={() => setClose(c)} className={pick(close === c)}>{c}</button>)}
                  </div>
                </fieldset>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-bold">연락처</span>
                  <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={100} required placeholder="연락받을 이메일이나 전화번호" className={field} />
                  <span className="text-xs leading-5 text-dim">담당자 이지은만 보며, 신청 건 연락에만 씁니다. 화면에 공개하지 않습니다.</span>
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-bold">하고 싶은 말 <span className="font-normal text-dim">(선택)</span></span>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="예: 주말 공연이 끝나면 손님이 그냥 지하철역으로 빠져나갑니다." className="rounded-xl border border-line bg-panel2/60 px-3 py-2.5 leading-6 outline-none focus:border-glow" />
                </label>
                <Notice text={err} />
                <Btn type="submit" disabled={busy || !ok}>{busy ? "보내는 중…" : "참여 신청 보내기"}</Btn>
              </form>
            </Card>
          </>
        )}
        <p className="text-center text-xs leading-5 text-dim">시연용 서비스입니다. 실제 계약이 맺어지지 않으며, 주민등록번호·사업자 계좌 같은 민감한 정보는 적지 마세요.</p>
      </div>
    </Shell>
  );
}
