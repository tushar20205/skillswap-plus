/* Demo-account smoke test — logs in as each of the 4 roles and hits
   their key endpoints, printing a PASS/FAIL matrix. Read-only (plus
   login). Run from server/:  node scripts/smoke-demo.js               */

const BASE = process.env.SMOKE_BASE || 'http://localhost:5000/api';
const PASSWORD = 'demo1234';

const ACCOUNTS = {
  learner:   'aarav@skillswap.demo',
  mentor:    'priya@skillswap.demo',
  candidate: 'vikram@skillswap.demo',
  admin:     'rohan@skillswap.demo'
};

let pass = 0, fail = 0;
const line = (ok, label, extra = '') => {
  console.log(`  ${ok ? '✅' : '❌'} ${label}${extra ? '  ·  ' + extra : ''}`);
  ok ? pass++ : fail++;
};

async function api(path, token, method = 'GET', body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

async function login(email) {
  const r = await api('/auth/login', null, 'POST', { email, password: PASSWORD });
  return { token: r.data?.data?.accessToken, user: r.data?.data?.user, status: r.status };
}

async function run() {
  console.log(`\n🔎 Smoke-testing demo accounts against ${BASE}\n`);

  // ── LEARNER (Aarav) ──
  console.log('LEARNER — Aarav Sharma');
  const a = await login(ACCOUNTS.learner);
  line(a.status === 200 && a.user?.role === 'user', 'Login + role=user', `role=${a.user?.role}`);
  line((await api('/users/profile', a.token)).status === 200, 'GET /users/profile');
  const aCourses = await api('/courses', a.token);
  line(aCourses.status === 200 && (aCourses.data?.data?.courses?.length >= 4), 'GET /courses (≥4 visible)', `${aCourses.data?.data?.courses?.length} courses`);
  line((await api('/sessions?status=open&limit=50', a.token)).status === 200, 'GET /sessions');
  line((await api('/bookings/me', a.token)).status === 200, 'GET /bookings/me');
  const aRef = await api('/users/me/referral', a.token);
  line(aRef.status === 200 && !!aRef.data?.data?.code, 'GET referral code', aRef.data?.data?.code);
  line((await api('/courses/mine', a.token)).status === 200, 'GET /courses/mine (enrolled)');

  // ── MENTOR (Priya) ──
  console.log('\nMENTOR — Priya Iyer');
  const m = await login(ACCOUNTS.mentor);
  line(m.status === 200 && m.user?.role === 'mentor', 'Login + role=mentor', `role=${m.user?.role}`);
  const mMine = await api('/courses/mine', m.token);
  line(mMine.status === 200 && (mMine.data?.data?.teaching?.length >= 2), 'GET /courses/mine teaching ≥2', `${mMine.data?.data?.teaching?.length} teaching`);
  const mIns = await api('/teaching/insights', m.token);
  line(mIns.status === 200, 'GET /teaching/insights', `lifetime=${mIns.data?.data?.lifetimeEarned ?? '?'}`);
  line((await api('/teaching/notes', m.token)).status === 200, 'GET /teaching/notes');
  line((await api('/assignments/my-assignments', m.token)).status === 200, 'GET /assignments/my-assignments');

  // ── CANDIDATE (Vikram) ──
  console.log('\nCANDIDATE — Vikram Joshi');
  const c = await login(ACCOUNTS.candidate);
  line(c.status === 200 && c.user?.role === 'mentor_candidate', 'Login + role=mentor_candidate', `role=${c.user?.role}`);
  const cApp = await api('/mentor-applications/me', c.token);
  line(cApp.status === 200 && cApp.data?.data?.application?.status === 'approved', 'Application approved', cApp.data?.data?.application?.status);
  const auds = await api('/mentor-feedback/auditions', c.token);
  line(auds.status === 200 && Array.isArray(auds.data?.data?.auditions), 'GET auditions list', `${auds.data?.data?.auditions?.length} open`);

  // ── ADMIN (Rohan) ──
  console.log('\nADMIN — Rohan Kapoor');
  const ad = await login(ACCOUNTS.admin);
  line(ad.status === 200 && ad.user?.role === 'admin', 'Login + role=admin', `role=${ad.user?.role}`);
  const ov = await api('/admin/overview', ad.token);
  line(ov.status === 200, 'GET /admin/overview', JSON.stringify(ov.data?.data || {}).slice(0, 80));
  line((await api('/admin/insights', ad.token)).status === 200, 'GET /admin/insights');
  const mentors = await api('/admin/mentors', ad.token);
  line(mentors.status === 200 && (mentors.data?.data?.mentors?.length >= 3 || mentors.data?.data?.length >= 3), 'GET /admin/mentors (≥3)');
  const cands = await api('/mentor-feedback/candidates', ad.token);
  line(cands.status === 200, 'GET candidates (admin)');
  const apps = await api('/mentor-applications?status=pending', ad.token);
  line(apps.status === 200, 'GET pending applications');

  // cross-role guard check
  console.log('\nSECURITY — role guards');
  const learnerOnAdmin = await api('/admin/overview', a.token);
  line(learnerOnAdmin.status === 403 || learnerOnAdmin.status === 401, 'Learner blocked from /admin/overview', `status=${learnerOnAdmin.status}`);

  console.log(`\n──────────────────────────────\n  RESULT: ${pass} passed, ${fail} failed\n──────────────────────────────\n`);
  process.exit(fail ? 1 : 0);
}

run().catch((e) => { console.error('Smoke test crashed:', e); process.exit(1); });
