"use client";
import { PlatformRevenue } from "@/components/platform";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { useEffect, useState } from "react";
import { Alley, Btn, Card, Gauge, Loading, Notice, Qr, Tag } from "@/components/ui";
import { act, useLive } from "@/lib/client";
import type { AdminView } from "@/lib/views";

export default function DemoPage() {
  const { data, error, reload } = useLive<AdminView>("role=admin");
  const [origin, setOrigin] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [frames, setFrames] = useState(0); // 초기화할 때 양쪽 화면을 새로 띄운다
  const [reveal, setReveal] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  if (!data) return <main className="p-6"><Loading error={error} /></main>;
  const run = async (a: Parameters<typeof act>[0]) => {
    setMsg(await act(a));
    await reload();
  };
  const local = /localhost|127\.0\.0\.1/.test(origin);

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="처음으로" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-panel text-dim"><Icon name="back" /></Link>
          <div>
            <h1 className="text-lg font-bold">심사위원 체험</h1>
            <p className="text-xs text-dim">{data.event.venue} · {data.event.title} {data.event.endsAt} 종료 · {data.event.note}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={data.phase === "confirmed" ? "glow" : data.phase === "failed" ? "bad" : "dim"}>
            {data.phase === "open" ? "예약·약정 받는 중" : data.phase === "confirmed" ? "확정됨" : "무산됨"}
          </Tag>
          <Tag>저장소: {data.store === "supabase" ? "Supabase" : "서버 메모리"}</Tag>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[400px_1fr_400px]">
        <Phone title="관객 화면" src="/audience" k={frames} />

        <div className="flex min-w-0 flex-col gap-4">
          <Card glow={data.phase === "confirmed"}>
            <Gauge need={data.gauge.need} have={data.gauge.have} total={data.gauge.total} phase={data.phase} litCount={data.gauge.litCount} />
            <div className="mt-6"><Alley shops={data.shops.map((s) => ({ ...s, pledged: !!s.pledge }))} big /></div>
            {data.lighters.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {data.lighters.map((l, i) => <Tag key={i} tone="glow"><Icon name="bulb" /> 점등자 {l.nick} · 가게 {l.lit}곳</Tag>)}
              </div>
            )}
          </Card>

          <Notice text={msg} />

          <PlatformRevenue live />

          <Card>
            <h2 className="text-sm font-bold">시연 조작</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn kind="ghost" onClick={() => { run({ type: "reset", preset: "start" }); setFrames((f) => f + 1); }}>처음부터 (확정까지 3팀)</Btn>
              <Btn kind="ghost" onClick={() => { run({ type: "reset", preset: "almost" }); setFrames((f) => f + 1); }}>확정 직전 (1팀 남음)</Btn>
              <Btn kind="ghost" onClick={() => { run({ type: "reset", preset: "empty" }); setFrames((f) => f + 1); }}>예약 열림 직후</Btn>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Btn kind={data.instant ? "main" : "ghost"} onClick={() => run({ type: "instant", on: !data.instant })}>
                시연용 즉시 확정: {data.instant ? "켜짐" : "꺼짐"}
              </Btn>
              <Btn kind="ghost" disabled={data.phase !== "open"} onClick={() => run({ type: "confirmNow" })}>마감 시각으로 넘기기 (전날 18시)</Btn>
            </div>
            <p className="mt-3 text-xs leading-5 text-dim">
              즉시 확정이 켜져 있으면 조건이 맞는 순간 바로 확정되고 예약금이 결제됩니다(모의). 끄면 실제처럼 마감 시각에 한 번에 확정합니다.
              초기화하면 이 브라우저의 관객 예약도 새로 시작합니다.
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">가게별 현황</h2>
              <button onClick={() => setReveal(!reveal)} className="text-xs text-dim underline">{reveal ? "비공개 조건 가리기" : "비공개 조건 보기 (운영자)"}</button>
            </div>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-dim">
                    <th className="py-1 font-normal">가게</th><th className="py-1 font-normal">조건 (N곳 / X건)</th><th className="py-1 text-right font-normal">예약</th><th className="py-1 text-right font-normal">상태</th>
                  </tr>
                </thead>
                <tbody>
                  {data.shops.map((s) => (
                    <tr key={s.id} className="border-t border-line">
                      <td className="py-2 font-medium">{s.name} <span className="text-xs text-dim">{s.kind}</span></td>
                      <td className="py-2 tabular-nums text-dim">{!s.pledge ? "약정 전" : reveal ? `${s.pledge.n}곳 / ${s.pledge.x}건` : "비공개"}</td>
                      <td className="py-2 text-right tabular-nums">{s.count}/{s.seats}팀</td>
                      <td className="py-2 text-right">{s.lit ? <Tag tone="glow">불 켜짐</Tag> : s.pickup ? <Tag tone="ok">포장 픽업</Tag> : <Tag>꺼짐</Tag>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <h2 className="text-sm font-bold">휴대폰으로 직접 해 보기</h2>
            <div className="mt-3 flex flex-wrap items-start gap-6">
              {origin && (
                <>
                  <figure className="flex flex-col items-center gap-1"><Qr text={`${origin}/audience`} size={130} /><figcaption className="text-xs text-dim">관객</figcaption></figure>
                  <figure className="flex flex-col items-center gap-1"><Qr text={`${origin}/owner`} size={130} /><figcaption className="text-xs text-dim">점주</figcaption></figure>
                </>
              )}
              {local && (
                <p className="max-w-xs text-xs leading-5 text-bad">
                  지금 주소가 localhost라서 이 QR은 이 컴퓨터에서만 열립니다. 휴대폰으로 열려면 배포 주소나 같은 와이파이의 IP 주소로 이 화면을 여세요.
                </p>
              )}
            </div>
          </Card>
        </div>

        <Phone title="점주 화면" src="/owner" k={frames} />
      </div>
    </main>
  );
}

function Phone({ title, src, k }: { title: string; src: string; k: number }) {
  return (
    <div className="hidden xl:block">
      <p className="mb-2 text-center text-sm font-bold text-dim">{title}</p>
      <div className="overflow-hidden rounded-[2rem] border-4 border-[#151b30] bg-night">
        <iframe key={k} src={src} title={title} className="h-[780px] w-full" />
      </div>
    </div>
  );
}
