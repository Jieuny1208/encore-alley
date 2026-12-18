-- 앙코르 골목: 상태 전체를 한 줄에 저장한다.
create table if not exists encore_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- 서버(서비스 키)만 읽고 쓴다. 브라우저에서 직접 접근하지 못하게 RLS를 켜고 정책은 두지 않는다.
alter table encore_state enable row level security;
-- 새 표 자동 권한 부여를 끈 프로젝트에서는 서버 역할에 직접 권한을 준다.
grant all on table encore_state to service_role;
