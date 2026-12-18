"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Qr, Sheet } from "./ui";

const enc = encodeURIComponent;

/** 공유 창: 휴대폰의 앱 공유(카카오톡·문자 등)와 앱별 바로가기, 링크 복사, QR 을 한곳에 모은다 */
export function ShareSheet({ open, onClose, text, url }: { open: boolean; onClose: () => void; text: string; url: string }) {
  const [canNative, setCanNative] = useState(false);
  const [copied, setCopied] = useState(false);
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
      await navigator.clipboard.writeText(`${text} ${url}`);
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
      <p className="rounded-xl bg-panel2 p-3 text-sm leading-6">{text}</p>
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
      {!canNative && <p className="mt-3 text-[0.6875rem] leading-5 text-dim">휴대폰에서 열면 카카오톡을 포함해 설치된 앱으로 바로 보낼 수 있습니다.</p>}
    </Sheet>
  );
}
