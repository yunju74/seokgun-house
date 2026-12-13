// 한 번만 쓰는 표 만들기 통로: 표가 생기면 이 파일은 지운다. 문의 내용은 읽지도 보내지도 않는다.
const { Client } = require('pg');
const SQL = `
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
`;
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 가능해요.' });
  const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
  if (!url) return res.status(500).json({ error: '데이터베이스 연결 정보가 없어요.' });
  const client = new Client({ connectionString: url.replace(/[?&]sslmode=[^&]*/, ''), ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    await client.query(SQL);
    const r = await client.query("select relrowsecurity as rls from pg_class where oid = 'public.inquiries'::regclass");
    return res.status(200).json({ ok: true, rls: r.rows[0].rls });
  } catch (e) {
    console.error('표 만들기 실패:', e.message);
    return res.status(500).json({ error: '표를 만들지 못했어요.' });
  } finally {
    await client.end().catch(() => {});
  }
};
