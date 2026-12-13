const crypto = require('node:crypto');
const SB_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const STATUSES = ['새 문의', '연락함', '완료'];
const MIN_PASSWORD = 16; // 반복해서 맞혀 보기 어렵도록 짧은 비밀번호는 받지 않는다
const sbHeaders = () => ({
  apikey: SB_KEY,
  ...(String(SB_KEY).startsWith('eyJ') ? { Authorization: `Bearer ${SB_KEY}` } : {}),
  'Content-Type': 'application/json',
});
const same = (a, b) => {
  const h = (s) => crypto.createHash('sha256').update(String(s)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || pass.length < MIN_PASSWORD) {
    return res.status(500).json({ error: `Vercel 환경변수 ADMIN_PASSWORD를 ${MIN_PASSWORD}자 이상으로 넣고 다시 배포해 주세요.` });
  }
  if (!same(req.headers['x-admin-password'] || '', pass)) return res.status(401).json({ error: '비밀번호가 맞지 않아요.' });
  if (!SB_URL || !SB_KEY) return res.status(500).json({ error: 'Supabase 연결 정보가 없어요. Vercel Storage를 확인해 주세요.' });

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${SB_URL}/rest/v1/inquiries?select=id,created_at,name,contact,work_type,status&order=created_at.desc&limit=500`, { headers: sbHeaders() });
      if (!r.ok) throw new Error(`Supabase ${r.status}`);
      return res.status(200).json({ rows: await r.json() });
    }
    if (req.method === 'PATCH') {
      let b = req.body || {};
      if (typeof b === 'string') { try { b = JSON.parse(b) || {}; } catch { b = {}; } }
      const id = Number(b.id);
      if (!Number.isInteger(id) || !STATUSES.includes(b.status)) return res.status(400).json({ error: '잘못된 요청이에요.' });
      const r = await fetch(`${SB_URL}/rest/v1/inquiries?id=eq.${id}`, {
        method: 'PATCH', headers: { ...sbHeaders(), Prefer: 'return=minimal' },
        body: JSON.stringify({ status: b.status, updated_at: new Date().toISOString() }),
      });
      if (!r.ok) throw new Error(`Supabase ${r.status}`);
      return res.status(200).json({ ok: true });
    }
  } catch (e) {
    console.error('관리자 요청 실패:', e.message);
    return res.status(500).json({ error: req.method === 'GET' ? '문의를 불러오지 못했어요.' : '상태를 바꾸지 못했어요.' });
  }
  return res.status(405).json({ error: '지원하지 않는 요청이에요.' });
};
