import { HaechiCredit } from "@/components/haechi";
import { Card, Shell, Tag } from "@/components/ui";
import { REAL_MENU_COUNT, REAL_MENUS_AT } from "@/lib/realMenus";
import { REAL_WALK_AT } from "@/lib/realWalk";

const rows = [
  { name: "서울 실시간 도시데이터", id: "OA-21285", from: "서울 열린데이터광장", use: "열린 골목 지도의 실시간 인구와 혼잡도 (화면에서 API를 직접 호출)", live: true },
  { name: "상권분석서비스 추정매출-상권", id: "OA-15572", from: "서울 열린데이터광장", use: "21~24시 매출과 결제 건수로 구한 건당 결제액 8.6만 원(광화문역 상권). 손익 카드의 기준값", live: false },
  { name: "상권분석서비스 점포-상권", id: "OA-15577", from: "서울 열린데이터광장", use: "상권·업종별 점포 수. 손익 계산과 탄력성 추정에 결합", live: false },
  { name: "서울시 문화행사 정보", id: "OA-15486", from: "서울 열린데이터광장", use: "오늘 각 골목 1.5km 안에서 열리는 실제 행사를 지도와 관객 화면에 표시 (API 직접 호출). 저녁 공연일 집계와 대상 골목 선정에도 사용", live: true },
  { name: "일반·휴게음식점 인허가 정보", id: "OA-16094, OA-16095", from: "서울 열린데이터광장", use: "영업 중인 음식점·카페의 위치와 업태로 골목별 대상 점포 선정", live: false },
  { name: "서울 생활인구", id: "OA-23016, OA-14991", from: "서울 열린데이터광장", use: "시간대별 방문 인구로 밤 수요 진단", live: false },
  { name: "KOPIS 공연 정보", id: "공연예술통합전산망", from: "예술경영지원센터", use: "공연 런타임으로 종료 시각 계산", live: false },
  { name: "공개 영업시간 조사", id: "2026.12.4. · 12.18.", from: "팀 자체 조사", use: "지도 서비스에 공개된 영업시간을 도로명별로 확인해 22시 이전 종료 비율을 집계. 12.4. 4개 골목 452곳, 12.18. 8개 골목 615곳(둘 다 금요일 기준, 영업시간이 적히지 않은 가게 제외)", live: false },
  { name: "화면에 나오는 가게 264곳", id: "2026.12.18.", from: "팀 자체 조사", use: "위 조사와 같은 방법으로 확인한 실제 가게의 상호·업종·도로명 주소·공개 영업 종료 시각. 골목마다 평소 일찍 닫는 24곳을 선정함. 대형 프랜차이즈와 쇼핑몰 입점 매장은 제외함. 모두 제휴 전이며, 약정 조건·예약·앙코르 세트(예약 손님용 세트)의 구성과 가격은 시연용 가정", live: false },
  { name: "가게 메뉴와 가격", id: REAL_MENUS_AT, from: "팀 자체 조사", use: `지도 서비스의 공개 장소 정보에 등록된 메뉴판을 가게별로 확인함. 264곳 가운데 메뉴가 공개된 ${REAL_MENU_COUNT}곳만 표시하고, 공개된 메뉴가 없는 가게는 비워 둠. 실제 가격은 가게에서 달라질 수 있음`, live: false },
  { name: "공연장에서 가게까지 도보 시간", id: REAL_WALK_AT, from: "팀 자체 계산", use: "공연장과 가게의 위치는 지도 서비스의 공개 장소 정보에서 확인하고, 걷는 길은 OpenStreetMap 길 자료(© OpenStreetMap 기여자)의 도보 경로로 계산함. 시간은 걷는 길 거리를 시속 4km로 나눈 값이며, 지도 앱의 길 안내와 1~2분 다를 수 있음", live: false },
];

export default function SourcesPage() {
  return (
    <Shell title="데이터 출처">
      <div className="flex flex-col gap-3">
        {rows.map((r) => (
          <Card key={r.name}>
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-bold">{r.name}</h2>
              <Tag>{r.id}</Tag>
              {r.live ? <Tag tone="glow">실시간 연동</Tag> : <Tag>사전 분석</Tag>}
            </div>
            <p className="mt-1 text-xs text-dim">{r.from}</p>
            <p className="mt-2 text-sm leading-6">{r.use}</p>
          </Card>
        ))}
        <p className="mt-2 text-center text-xs leading-5 text-dim">
          「사전 분석」은 미리 계산한 결과를 서비스 기준값으로 쓴 데이터입니다.
          <br />
          예약·약정에 쓰는 공연 일정과 약정 조건은 시연용 가상 자료이고, 가게는 실제 가게(제휴 전)입니다. 지도: © OpenStreetMap 기여자.
        </p>
      </div>
      <HaechiCredit className="mt-6" />
    </Shell>
  );
}
