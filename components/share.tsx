"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Qr, Sheet } from "./ui";

const enc = encodeURIComponent;

/** 공유 창: 휴대폰의 앱 공유(카카오톡·문자 등)와 앱별 바로가기, 링크 복사, QR 을 한곳에 모은다 */
export function ShareSheet({ open, onClose, text: initial, url: base }: { open: boolean; onClose: () => void; text: string; url: string }) {
  // 메신저는 한 번 본 주소의 미리보기를 오래 기억한다. 미리보기 그림을 바꾼 뒤에도 예전 모습이 뜨지 않게 주소에 판 번호를 붙인다
  const url = base ? `${base}${base.includes("?") ? "&" : "?"}v=3` : base;
  const [canNative, setCanNative] = useState(false);
  const [copied, setCopied] = useState(false);
  // 보내기 전에 내 말투로 고칠 수 있다. 창을 열 때마다 최신 상황으로 다시 채운다
  const [msg, setMsg] = useState(initial);
  useEffect(() => {
    if (open) setMsg(initial);
  }, [open, initial]);
  const text = msg.trim() || initial;
  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);
  const native = async () => {
    try {
      await navigator.share({ title: "앙코르 골목", text, url });
      onClose();
    } catch {
      /* 공유를 취소한 경우 */
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 복사 권한이 없는 경우 */
    }
  };
  const apps = [
    { t: "문자", href: `sms:?&body=${enc(`${text} ${url}`)}` },
    { t: "메일", href: `mailto:?subject=${enc("앙코르 골목")}&body=${enc(`${text}\n${url}`)}` },
    { t: "밴드", href: `https://band.us/plugin/share?body=${enc(`${text} ${url}`)}&route=${enc(url)}` },
    { t: "라인", href: `https://social-plugins.line.me/lineit/share?url=${enc(url)}&text=${enc(text)}` },
    { t: "텔레그램", href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}` },
    { t: "X", href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}` },
    { t: "페이스북", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
  ];
  return (
    <Sheet open={open} onClose={onClose} title="공유하기">
      <p className="mb-1.5 text-xs text-dim">받는 사람에게 이렇게 보여요 · 글을 눌러 내 말투로 고칠 수 있어요</p>
      <div className="rounded-2xl rounded-tl-sm bg-panel2 p-3">
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={7} maxLength={400} aria-label="보낼 글" className="w-full resize-none rounded-lg border border-transparent bg-transparent text-sm leading-6 focus:border-line focus:bg-panel focus:px-2 focus:py-1" />
        <div className="mt-2 overflow-hidden rounded-xl border border-line bg-panel">
          {/* 링크에 붙는 미리보기 그림: 첫 화면 배너와 같은 모습 (app/opengraph-image.tsx) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/opengraph-image" alt="밤 골목에 불이 켜지고 그 사이에 해치가 서 있는 앙코르 골목 배너" width={1200} height={630} className="block aspect-[1200/630] w-full bg-[#0b0f1e] object-cover" />
          <div className="p-3">
            <p className="text-sm font-bold">앙코르 골목 — 예약 하나로 골목을 깨웁니다</p>
            <p className="mt-0.5 text-xs leading-5 text-dim">공연 끝난 밤, 예약이 모이면 일찍 닫던 골목 가게들이 그날 밤만 함께 엽니다. 예약은 0원.</p>
            <p className="mt-1 truncate text-xs text-dim">{url.replace(/^https?:\/\//, "")}</p>
          </div>
        </div>
      </div>
      {canNative && (
        <button type="button" onClick={native} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-glow px-4 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">
          <Icon name="share" /> 카카오톡 등 다른 앱으로 보내기
        </button>
      )}
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {apps.map((a) => (
          <li key={a.t}>
            <a href={a.href} target={a.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-xl border border-line bg-panel text-sm font-medium hover:border-dim/60">{a.t}</a>
          </li>
        ))}
        <li>
          <button type="button" onClick={copy} className="flex min-h-12 w-full items-center justify-center rounded-xl border border-line bg-panel text-sm font-medium hover:border-dim/60">{copied ? "복사됨" : "링크 복사"}</button>
        </li>
      </ul>
      <div className="mt-4 flex items-center gap-4 rounded-xl border border-line/70 p-3">
        <Qr text={url} size={96} />
        <p className="text-xs leading-5 text-dim"><span className="block text-sm font-bold text-ink">옆 사람에게 보여 주기</span>카메라로 찍으면 이 골목의 예약 화면이 바로 열립니다.</p>
      </div>
      {!canNative && <p className="mt-3 text-xs leading-5 text-dim">휴대폰에서 열면 카카오톡을 포함해 설치된 앱으로 바로 보낼 수 있습니다.</p>}
    </Sheet>
  );
}
