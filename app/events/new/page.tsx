"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Btn, Card, Notice, Shell } from "@/components/ui";
import { ALLEYS } from "@/lib/seed";
import { EVENT_KINDS } from "@/lib/userEvents";

const pick = (on: boolean) => `min-h-10 rounded-lg border px-3 text-sm font-medium ${on ? "border-glow bg-glow/15 text-glow2" : "border-line bg-panel text-dim hover:border-dim/60"}`;
const field = "min-h-11 rounded-xl border border-line bg-panel2/60 px-3 outline-none focus:border-glow";
const today = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/** 팝업·소규모 공연 등록: 공공 문화행사 정보에 없는 행사를 주최자가 직접 올린다. 운영자 확인 뒤 게시된다. */
export default function NewEventPage() {
  const [alley, setAlley] = useState("seongsu");
  const [kind, setKind] = useState<string>(EVENT_KINDS[0]);
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [link, setLink] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("alley");
    if (a && ALLEYS[a]) setAlley(a);
    setDate(today());
  }, []);

  const ok = title.trim().length >= 2 && place.trim().length >= 2 && date && time.trim().length >= 2 && contact.trim().length >= 5;
  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/events/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alley, kind, title, place, date, time, link, contact }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "보내지 못했어요.");
      else setDone(true);
    } catch {
      setErr("서버에 연결하지 못했어요.");
    }
    setBusy(false);
  };

  return (
    <Shell title="팝업·소규모 공연 등록" sub="공공 문화행사 정보에 없는 행사를 주최자가 직접 올립니다.">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        {done ? (
          <Card>
            <h2 className="text-lg font-extrabold">등록 신청을 받았습니다</h2>
            <p className="mt-2 text-sm leading-6 text-dim">운영자가 내용을 확인한 뒤 게시합니다. 게시되면 행사 당일 그 골목의 「주변 행사」에 「주최자 등록」 표시와 함께 나오고, 행사가 끝나는 시각에 맞춰 골목 가게들이 연장영업을 모을 수 있습니다.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/map" className="inline-flex min-h-11 items-center rounded-xl bg-glow px-4 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">골목 지도 보기</Link>
              <button type="button" onClick={() => { setDone(false); setTitle(""); }} className="min-h-11 rounded-xl border border-line bg-panel px-4 text-sm font-medium hover:border-dim/60">하나 더 등록</button>
            </div>
          </Card>
        ) : (
          <Card>
            <p className="mb-5 rounded-xl bg-panel2/70 p-3.5 text-sm leading-6">
              <b>왜 직접 등록하나요?</b> 화면의 주변 행사는 서울시에 등록된 공공 문화행사만 자동으로 가져옵니다. 팝업스토어나 작은 공연은 그 자료에 거의 없어서, 여는 분이 직접 알려 주셔야 골목이 그 시간에 맞춰 준비할 수 있습니다. 등록은 무료입니다.
            </p>
            <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">어느 골목 근처인가요?</span>
                <select value={alley} onChange={(e) => setAlley(e.target.value)} className={field}>
                  {Object.entries(ALLEYS).map(([id, a]) => <option key={id} value={id}>{a.name} ({a.district})</option>)}
                </select>
              </label>
              <div className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">행사 종류</span>
                <div role="group" aria-label="행사 종류" className="flex flex-wrap gap-2">
                  {EVENT_KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pick(kind === k)}>{k}</button>)}
                </div>
              </div>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">행사 이름</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} className={field} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">장소</span>
                <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={60} placeholder="건물 이름이나 주소" className={field} />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-bold">날짜</span>
                  <input type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} className={field} />
                </label>
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-bold">시간 <span className="font-normal text-dim">· 끝나는 시각이 중요해요</span></span>
                  <input value={time} onChange={(e) => setTime(e.target.value)} maxLength={40} placeholder="예: 19:00~21:30" className={field} />
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">안내 링크 <span className="font-normal text-dim">· 선택</span></span>
                <input value={link} onChange={(e) => setLink(e.target.value)} maxLength={200} placeholder="https://" inputMode="url" className={field} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-bold">확인 연락처</span>
                <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={100} placeholder="전화번호나 메일" className={field} />
                <span className="text-xs leading-5 text-dim">운영자가 내용을 확인할 때만 쓰고, 화면에는 나오지 않습니다.</span>
              </label>
              <Notice text={err} />
              <Btn type="submit" disabled={busy || !ok}>{busy ? "보내는 중…" : "등록 신청하기"}</Btn>
            </form>
          </Card>
        )}
      </div>
    </Shell>
  );
}
