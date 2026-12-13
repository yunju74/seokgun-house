-- 문의를 저장할 표. 정책은 만들지 않는다: 브라우저로는 접근 불가, 서버(/api)만 접근
create table if not exists public.inquiries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  contact text not null,
  work_type text not null check (work_type in ('집 전체', '부분 시공', '상가·사무실')),
  consent boolean not null default false,
  status text not null default '새 문의' check (status in ('새 문의', '연락함', '완료')),
  updated_at timestamptz
);
alter table public.inquiries enable row level security;
revoke all on public.inquiries from anon, authenticated;
