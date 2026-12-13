const SB_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const WORK_TYPES = ['집 전체', '부분 시공', '상가·사무실'];
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const sbHeaders = () => ({
  apikey: SB_KEY,
  ...(String(SB_KEY).startsWith('eyJ') ? { Authorization: `Bearer ${SB_KEY}` } : {}),
  'Content-Type': 'application/json',
});

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 가능해요.' });
  if (!SB_URL || !SB_KEY) {
    console.error('Supabase 연결 정보가 없음: Vercel Storage 연결 후 다시 배포');
    return res.status(500).json({ error: '지금은 문의를 받을 수 없어요. 잠시 뒤 다시 시도해 주세요.' });
  }
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b) || {}; } catch { b = {}; } }
  if (b.website) return res.status(200).json({ ok: true }); // 스팸 함정 칸(사람에게는 안 보임)

  const row = { name: clip(b.name, 50), contact: clip(b.contact, 100), work_type: clip(b.work_type, 20), consent: b.consent === true };
  if (!row.name || !row.contact) return res.status(400).json({ error: '이름과 연락처를 적어 주세요.' });
  if (!WORK_TYPES.includes(row.work_type)) return res.status(400).json({ error: '공사 종류를 골라 주세요.' });
  if (!row.consent) return res.status(400).json({ error: '개인정보 수집·이용에 동의해 주세요.' });

  try {
    const r = await fetch(`${SB_URL}/rest/v1/inquiries`, {
      method: 'POST', headers: { ...sbHeaders(), Prefer: 'return=minimal' }, body: JSON.stringify(row),
    });
    if (!r.ok) throw new Error(`Supabase ${r.status}`);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('문의 저장 실패:', e.message);
    return res.status(500).json({ error: '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.' });
  }
};
