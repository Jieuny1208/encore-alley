import Link from "next/link";
import { HaechiCredit, HaechiGuide } from "@/components/haechi";
import { Shell } from "@/components/ui";

export default function NotFound() {
  return (
    <Shell title="이 골목은 지도에 없어요" sub="주소가 바뀌었거나 잘못 들어온 것 같습니다.">
      <div className="mx-auto max-w-2xl">
        <HaechiGuide pose="basic" height={128} title={<h2 className="text-lg font-extrabold">길을 잃으셨나요?</h2>}>
          <p className="text-sm leading-6 text-dim">찾으시는 화면이 없습니다. 첫 화면에서 다시 시작하거나 골목 지도에서 골목을 골라 주세요.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-glow px-4 text-sm font-bold text-[#1a1200] hover:bg-[#ffbd4d]">첫 화면으로</Link>
            <Link href="/map" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-panel px-4 text-sm font-medium hover:border-dim/60">골목 지도</Link>
          </div>
          <HaechiCredit className="mt-3" />
        </HaechiGuide>
      </div>
    </Shell>
  );
}
