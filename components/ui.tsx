"use client";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Help } from "./term";
import { isEmbed } from "@/lib/client";
import { ChatHelper } from "./chat";
import { SiteFooter, SiteHeader, TabBar } from "./site";

export function Shell({ title, sub, children, action }: { title: string; sub?: string; children: React.ReactNode; back?: string | null; action?: React.ReactNode }) {
  const [embed, setEmbed] = useState(false);
  useEffect(() => setEmbed(isEmbed()), []);
  // 체험 화면의 폰 틀 안: 메뉴 없이 내용만
  if (embed)
    return (
      <main className="mx-auto w-full max-w-6xl px-4 pb-10 pt-5">
        <div className="mb-5">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          {sub && <p className="mt-1 text-sm text-dim">{sub}</p>}
        </div>
        {children}
      </main>
    );
  return (
    <>
      <SiteHeader night />
      <div className="night-hero night-vars page-band is-lit">
        <div className="mx-auto w-full max-w-6xl px-4 pb-7 pt-7 sm:px-6 md:pb-9 md:pt-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-xs font-bold tracking-wide text-[#ffd58a]">
            <span className="hero-dot h-1.5 w-1.5 rounded-full bg-[#ffb93d]" />
            앙코르 골목 · 공연 뒤 한 시간 더
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 key={title} className="hero-title lamp-on font-extrabold tracking-tight">{title}</h1>
              {sub && <p className="mt-2 text-sm leading-6 text-white/70">{sub}</p>}
            </div>
            {action}
          </div>
          <div aria-hidden="true" className="band-bulbs mt-5 max-w-xs">
            {Array.from({ length: 9 }, (_, i) => <span key={i} />)}
          </div>
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8">
        {children}
        <p className="mt-8 text-center text-xs text-dim md:hidden">
          <Link href="/inquiry" className="underline underline-offset-2">문의·기능 요청</Link>
          <span className="mx-2">·</span>
          <Link href="/sources" className="underline underline-offset-2">데이터 출처</Link>
        </p>
      </main>
      <div className="hidden md:block"><SiteFooter /></div>
      <TabBar />
      <ChatHelper />
    </>
  );
}

export function Card({ children, className = "", glow = false }: { children: React.ReactNode; className?: string; glow?: boolean }) {
  return (
    <section
      className={`rounded-2xl border p-5 ${glow ? "border-glow/50 bg-gradient-to-b from-[#fff3d6] to-[#fffaf0] shadow-[0_8px_30px_rgba(247,165,28,0.18)]" : "border-line/80 bg-panel shadow-[0_1px_2px_rgba(21,27,48,0.05)]"} ${className}`}
    >
      {children}
    </section>
  );
}

export function Btn({
  children, onClick, kind = "main", disabled, className = "", type = "button",
}: {
  children: React.ReactNode; onClick?: () => void; kind?: "main" | "ghost" | "danger"; disabled?: boolean; className?: string; type?: "button" | "submit";
}) {
  const k =
    kind === "main"
      ? "bg-glow text-[#1a1200] font-bold hover:bg-[#ffbd4d]"
      : kind === "danger"
        ? "border border-bad/50 text-bad hover:bg-bad/10"
        : "border border-line bg-panel2 text-ink hover:border-dim/60";
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow2 ${k} ${className}`}>
      {children}
    </button>
  );
}

export function Tag({ children, tone = "dim" }: { children: React.ReactNode; tone?: "dim" | "glow" | "ok" | "bad" }) {
  const t = { dim: "bg-panel2 text-dim", glow: "bg-glow/20 text-glow2", ok: "bg-ok/15 text-ok", bad: "bg-bad/15 text-bad" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}

/** 골목 그림: 조건이 맞은 가게에 불이 켜진다 */
/** pending: 조건은 맞았지만 마감 전(확정 대기). 불은 켜지 않고 테두리만 주황으로 */
export function Alley({ shops, big = false, pending = false }: { shops: { id: string; name: string; lit: boolean; pledged?: boolean }[]; big?: boolean; pending?: boolean }) {
  const many = shops.length > 12; // 가게가 많으면 한 줄에 12곳씩 작게 그린다
  return (
    <div className={`grid gap-1.5 ${many ? (big ? "grid-cols-6 sm:grid-cols-12" : "grid-cols-12") : big ? (shops.length <= 6 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-4 sm:grid-cols-8") : shops.length <= 6 ? "grid-cols-6" : "grid-cols-8"}`} role="img" aria-label={`가게 ${shops.length}곳 중 ${shops.filter((s) => s.lit).length}곳에 불이 켜짐`}>
      {shops.map((s) => (
        <div key={s.id} className="flex flex-col items-center gap-1">
          <div
            className={`relative w-full overflow-hidden rounded-t-md border-x border-t ${big ? (many ? "h-14" : "h-24") : many ? "h-8" : "h-11"} ${
              s.lit ? (pending ? "border-2 border-glow bg-[#fff3d6]" : "lit-on border-glow bg-gradient-to-b from-[#ffd98a] to-[#ff9d1f] shadow-[0_0_24px_rgba(255,181,58,0.75)]") : "border-line bg-[#e3e7f2]"
            }`}
          >
            <div className={`absolute inset-x-0 top-0 ${big ? "h-3" : "h-1.5"} ${s.lit ? (pending ? "bg-[#f0c070]" : "bg-[#b3530a]") : "bg-[#c5cce0]"}`} />
            <div
              className={`absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-sm ${big ? (many ? "h-6 w-3.5" : "h-10 w-6") : many ? "h-3 w-1.5" : "h-4 w-2.5"} ${s.lit && !pending ? "bg-[#7a3a05]" : s.pledged === false ? "bg-[#d3d9e8]" : "bg-[#222c4d]"}`}
            />
          </div>
          {big && (!many || s.lit) && <span className={`w-full truncate text-center text-xs ${s.lit ? "font-bold text-glow2" : "text-dim"}`}>{s.name}</span>}
        </div>
      ))}
    </div>
  );
}

/** 점등 게이지: 골목 합계로만 보여 준다 */
export function Gauge({ need, have, total, phase, litCount }: { need: number; have: number; total: number; phase: string; litCount: number }) {
  const lit = phase === "confirmed" || need === 0;
  const pct = lit ? 100 : need < 0 || total === 0 ? 0 : Math.round((have / total) * 100);
  const label =
    phase === "confirmed"
      ? `골목 점등 확정 · 가게 ${litCount}곳`
      : phase === "failed"
        ? "이번 공연은 성사되지 않았어요"
        : need === 0
          ? `조건 충족 · 마감 때 가게 ${litCount}곳 확정 예정`
          : need < 0
            ? "약정한 가게를 기다리는 중"
            : `확정까지 ${need}팀`;
  return (
    <div>
      <div className="mb-2 flex items-end justify-between">
        <span className={`text-2xl font-extrabold ${lit && phase !== "failed" ? "text-glow2" : "text-ink"}`}>{label}{phase === "open" && need > 0 && <Help k="확정까지" />}</span>
        {phase === "open" && need > 0 && <span className="shrink-0 text-xs text-dim">첫 점등 묶음 {have}/{total}팀<Help k="첫 점등 묶음" /></span>}
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-panel2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="점등 게이지">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${phase === "failed" ? "bg-line" : "bg-gradient-to-r from-[#ff9d1f] to-[#ffd98a] shadow-[0_0_12px_rgba(255,181,58,0.8)]"}`}
          style={{ width: `${phase === "failed" ? 0 : pct}%` }}
        />
      </div>
    </div>
  );
}

export function Qr({ text, size = 180 }: { text: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    QRCode.toDataURL(text, { width: size * 2, margin: 1, color: { dark: "#0a0f1e", light: "#ffffff" } }).then((u) => on && setSrc(u));
    return () => {
      on = false;
    };
  }, [text, size]);
  return (
    <div className="grid place-items-center rounded-xl bg-white p-2" style={{ width: size + 16, height: size + 16 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="QR 코드" width={size} height={size} />}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="rise max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-full bg-panel2 text-dim"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notice({ text, tone = "bad" }: { text: string | null; tone?: "bad" | "ok" }) {
  if (!text) return null;
  return (
    <p role="alert" className={`rounded-xl px-3 py-2 text-sm ${tone === "bad" ? "bg-bad/15 text-bad" : "bg-ok/15 text-ok"}`}>
      {text}
    </p>
  );
}

export function Loading({ error }: { error?: string | null }) {
  return <p className="py-16 text-center text-sm text-dim">{error ?? "불러오는 중…"}</p>;
}

export function Stepper({ value, set, min, max, label }: { value: number; set: (n: number) => void; min: number; max: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" aria-label={`${label} 줄이기`} disabled={value <= min} onClick={() => set(value - 1)} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel2 text-xl">−</button>
      <span className="w-10 text-center text-2xl font-extrabold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" aria-label={`${label} 늘리기`} disabled={value >= max} onClick={() => set(value + 1)} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-panel2 text-xl">+</button>
    </div>
  );
}
