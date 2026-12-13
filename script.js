// 평면도: 고른 곳에 맞춰 문의 폼의 공사 종류를 미리 골라 준다
const rooms = [...document.querySelectorAll('.room')];
const homeRooms = rooms.filter((r) => !r.classList.contains('store'));
const store = document.querySelector('.store');
const result = document.getElementById('plan-result');
const pickHome = document.getElementById('pick-home');
const form = document.getElementById('inquiry');
const isOn = (r) => r.getAttribute('aria-pressed') === 'true';
const setOn = (r, on) => r.setAttribute('aria-pressed', String(on));

function updatePlan() {
  const home = homeRooms.filter(isOn);
  const allHome = home.length === homeRooms.length;
  let type = '';
  if (isOn(store) && !home.length) type = '상가·사무실';
  else if (!isOn(store) && allHome) type = '집 전체';
  else if (!isOn(store) && home.length) type = '부분 시공';

  form.querySelectorAll('[name="work_type"]').forEach((i) => { i.checked = i.value === type; });
  pickHome.textContent = allHome ? '집 전체 해제' : '집 전체 고르기';

  if (type) {
    result.textContent = `문의 폼의 공사 종류를 '${type}'에 맞춰 두었어요.`;
  } else if (home.length) {
    result.textContent = '집과 가게를 함께 골랐어요. 문의 폼에서 먼저 상담할 종류를 하나 골라 주세요.';
  } else {
    result.textContent = '아직 고른 곳이 없어요.';
  }
}

rooms.forEach((r) => r.addEventListener('click', () => { setOn(r, !isOn(r)); updatePlan(); }));
pickHome.addEventListener('click', () => {
  const on = !homeRooms.every(isOn);
  homeRooms.forEach((r) => setOn(r, on));
  updatePlan();
});


// '하는 일'에서 누른 공사 종류를 폼에 골라 둔다
document.querySelectorAll('[data-type]').forEach((a) => a.addEventListener('click', () => {
  form.querySelectorAll('[name="work_type"]').forEach((i) => { i.checked = i.value === a.dataset.type; });
}));

// 처음 한 번만 바닥 깔기 움직임. 누르면 바로 멈춘다
const plan = document.querySelector('.plan');
plan.classList.add('intro');
const endIntro = () => plan.classList.remove('intro');
plan.addEventListener('pointerdown', endIntro, { once: true });
plan.addEventListener('keydown', endIntro, { once: true });
setTimeout(endIntro, 2300);
// 문의 보내기
const errorBox = document.getElementById('form-error');
const done = document.getElementById('done');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('[type="submit"]');
  const data = new FormData(form);
  errorBox.hidden = true;
  button.disabled = true;
  button.textContent = '보내는 중';
  try {
    const r = await fetch('/api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.get('name'),
        contact: data.get('contact'),
        work_type: data.get('work_type'),
        website: data.get('website'),
        consent: document.getElementById('consent').checked,
      }),
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok || !body.ok) throw new Error(body.error || '문의를 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.');
    form.reset();
    form.hidden = true;
    done.hidden = false;
    done.focus();
  } catch (err) {
    errorBox.textContent = err instanceof TypeError
      ? '인터넷 연결을 확인하고 다시 눌러 주세요.'
      : err.message;
    errorBox.hidden = false;
  } finally {
    button.disabled = false;
    button.textContent = '견적·상담 문의하기';
  }
});
