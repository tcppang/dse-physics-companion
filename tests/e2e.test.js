// End-to-end test of the REAL site code in Firebase mode, against local Auth + Firestore emulators.
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs');
const SP = process.argv[2], FBM = process.argv[3], XLSX = process.argv[4];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } });
  const cfgSrc = fs.readFileSync('/home/user/physics-app/public/js/config.js', 'utf8')
    .replace(/firebase:\s*\{[\s\S]*?\n  \},/, 'firebase: { apiKey: "demo-key", authDomain: "demo-dse.firebaseapp.com", projectId: "demo-dse" },\n  useEmulators: { auth: "http://127.0.0.1:9099", firestoreHost: "127.0.0.1", firestorePort: 8085 },');
  await ctx.route('**/js/config.js', (r) => r.fulfill({ body: cfgSrc, contentType: 'application/javascript' }));
  // the local library is 10.14.1 and imports its core by that version's URL, so load that version everywhere
  const storeSrc = fs.readFileSync('/home/user/physics-app/public/js/store.js', 'utf8').replace('firebasejs/10.12.2/', 'firebasejs/10.14.1/');
  await ctx.route('**/js/store.js', (r) => r.fulfill({ body: storeSrc, contentType: 'application/javascript' }));
  await ctx.route('https://www.gstatic.com/firebasejs/**', (r) => { const f = r.request().url().split('/').pop(); r.fulfill({ path: `${FBM}/${f}`, contentType: 'application/javascript' }); });
  await ctx.route('https://cdnjs.cloudflare.com/**xlsx.full.min.js', (r) => r.fulfill({ path: XLSX, contentType: 'application/javascript' }));
  await ctx.route('https://fonts.googleapis.com/**', (r) => r.abort());
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/fonts|ERR_FAILED|ERR_BLOCKED|net::/.test(m.text()) && errs.push(m.text()));
  let pass = 0, fail = 0;
  const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
  const signIn = async (uid, email, name) => {
    await p.goto('http://localhost:8768/'); await p.waitForFunction(() => window.__fbTest, null, { timeout: 15000 });
    await p.evaluate(async ({ uid, email, name }) => { const { auth, a } = window.__fbTest; await a.signOut(auth); await a.signInWithCredential(auth, a.GoogleAuthProvider.credential(JSON.stringify({ sub: uid, email, email_verified: true, name }))); }, { uid, email, name });
    await p.waitForFunction((email) => { const m = document.querySelector('main'); return m && !/Loading/.test(m.innerText) && window.__fbTest.auth.currentUser && window.__fbTest.auth.currentUser.email === email; }, email, { timeout: 15000 });
    await p.waitForTimeout(1200);
  };
  const closePops = async () => { while (await p.$('.celebrate')) { await p.click('.celebrate'); await p.waitForTimeout(80); } };
  const read = (path) => p.evaluate(async (path) => { try { const { db, f } = window.__fbTest; const s = await f.getDoc(f.doc(db, path)); return s.exists() ? s.data() : null; } catch (e) { return { __error: path + ': ' + e.message }; } }, path);

  // ---- teacher (personal Gmail): dashboard, student list, week settings
  await signIn('t-gmail', 'tcppang819@gmail.com', 'Chin Pang');
  await p.waitForTimeout(1500);
  ok('teacher (tcppang819@gmail.com) sees the dashboard without errors', (await p.innerText('main')).includes('Class dashboard') && !(await p.$('main .error')), (await p.$('main .error')) ? await p.innerText('main .error') : '');
  await p.click('[data-act=d-roster]'); await p.waitForTimeout(300);
  await p.setInputFiles('#roster-file', `${SP}/roster.csv`); await p.waitForSelector('.check');
  await p.click('[data-act=d-roster-save]'); await p.waitForTimeout(1500);
  ok('student list uploaded', (await read('settings/roster'))?.count === 2);
  await p.click('.week-panel summary');
  const idx = await p.$$eval('.wk-focus', (e) => e.findIndex((x) => x.dataset.group === '51-PHY'));
  await p.selectOption(`#wk-focus-${idx}`, 'wave'); await p.fill(`#wk-goal-${idx}`, '2500'); await p.click('[data-act=d-week-save]'); await p.waitForTimeout(800);
  ok('week settings saved', (await read('settings/week'))?.focus?.['51-PHY'] === 'wave');

  // ---- student on the list
  await signIn('s1', 's1@plklsp.edu.hk', 'Test One');
  ok('student sees the First login welcome', !!(await p.$('.celebrate')) && (await p.innerText('.celebrate')).includes('First login'));
  await closePops();
  ok('Today page with tab bar', await p.isVisible('#tabbar') && (await p.innerText('main')).includes('Today'));
  ok('focus quest set by the teacher', (await p.innerText('main')).length > 0 && (await (async () => { await p.click('[data-act=tab-goals]'); await p.waitForTimeout(300); return (await p.innerText('.quest-card')).includes('Wave Motion'); })()));
  await p.click('[data-act=tab-home]'); await p.waitForTimeout(300);
  await p.click('[data-act=start-all]'); await p.waitForTimeout(300);
  const ansIdx = () => p.evaluate(() => { const q = document.querySelector('.prompt-big').textContent.trim(); const un = (x) => x.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); for (const t of window.TOPICS) for (const c of t.cards) if (un(c.question) === q) return c.qc.answer; return -1; });
  for (let k = 0; k < 5; k++) {
    await closePops();
    const a = await ansIdx(), n = await p.locator('.qc-opt').count();
    await p.click(`.qc-opt >> nth=${k === 4 ? (a + 1) % n : a}`); await p.click('.cb.confident'); await p.waitForTimeout(150);
    await closePops(); await p.click('[data-act=next]'); await p.waitForTimeout(700);
  }
  await closePops(); await p.click('[data-act=end-session]'); await p.waitForTimeout(800);
  const UID = await p.evaluate(() => window.__fbTest.auth.currentUser.uid);
  const u = await read('users/' + UID);
  const today = Object.keys(u?.activity || {})[0];
  const cards = (await read('users/' + UID + '/progress/heat'))?.cards || {};
  ok('cards saved to progress, with their group', Object.keys(cards).length === 5 && Object.values(cards).filter((c) => c.group === 'ic').length === 1, Object.values(cards).map((c) => c.group).join(','));
  ok('daily activity saved (streak)', (u?.activity?.[today] || 0) >= 5, JSON.stringify(u?.activity));
  ok('XP saved', (u?.xpTotal || 0) >= 50, 'xpTotal=' + u?.xpTotal);
  ok('first login saved', !!u?.firstLogin);
  ok('group and class filled from the list', u?.class === '51-PHY');
  const week = (await p.evaluate(() => window.Game.weekKey(Date.now())));
  const ch = await read(`challenge/${week}_51-PHY`);
  ok('class challenge total updated', (ch?.xp || 0) >= 50 && (ch?.reviews || 0) >= 5, JSON.stringify(ch));
  ok('the streak shows on Today', (await p.innerText('.streak-num b')) === '1');
  // amendment for the wrong answer
  await p.click('[data-act=tab-review]'); await p.waitForTimeout(400);
  ok('Review lists 1 amendment to do', (await p.locator('.amend-card .item').count()) === 1);
  await p.click('.amend-card .item'); await p.waitForTimeout(300);
  await p.click('[data-act=amend-pick] >> nth=0'); await p.waitForTimeout(150);
  await p.fill('#amend-text', 'I thought it was about mass, but temperature is about the average kinetic energy.'); await p.click('#amend-submit'); await p.waitForTimeout(1200);
  await closePops();
  const am = await p.evaluate(async () => { const { db, f } = window.__fbTest; const s = await f.getDocs(f.query(f.collection(db, 'amendments'), f.where('uid', '==', window.__fbTest.auth.currentUser.uid))); return s.docs.map((d) => d.data()); });
  ok('amendment saved as pending', am.length === 1 && am[0].status === 'pending', JSON.stringify(am.map((x) => x.status)));
  // boss result
  await p.evaluate(async () => { await window.Store.saveBoss('heat', { score: 9, won: true }); });
  ok('boss result saved', !!(await read('users/' + UID))?.boss?.heat?.wonAt);

  // ---- student NOT on the list
  await signIn('s9', 's9@plklsp.edu.hk', 'Not Listed');
  ok('student not on the list is turned away', (await p.innerText('main')).includes("not on the physics student list"));

  // ---- teacher (school account) checks the amendment
  await signIn('t-school', 'tcp@plklsp.edu.hk', 'Teacher');
  ok('teacher (tcp@plklsp.edu.hk) sees the dashboard', (await p.innerText('main')).includes('Class dashboard') && !(await p.$('main .error')));
  await p.click('[data-act=d-tab][data-tab=amend]'); await p.waitForTimeout(300);
  ok('amendment appears for the teacher', (await p.locator('.amend-item').count()) === 1);
  await p.fill('#amend-note-0', 'Good.'); await p.click('.amend-item [data-status=ok]'); await p.waitForTimeout(800);
  const am2 = await p.evaluate(async () => { const { db, f } = window.__fbTest; const s = await f.getDocs(f.collection(db, 'amendments')); return s.docs.map((d) => d.data().status); });
  ok('teacher marked it OK', am2[0] === 'ok');
  await p.click('[data-act=d-tab][data-tab=students]'); await p.waitForTimeout(300);
  const row = (await p.$$eval('tbody tr', (r) => r.map((x) => x.innerText.replace(/\s+/g, ' ')))).find((t) => t.includes('TEST ONE')) || '';
  ok('student row shows progress, level and streak', /TEST ONE/.test(row) && !/Not signed in/.test(row), row.slice(0, 140));
  ok('Chinese name from the CSV kept', row.includes('測試'));

  // ---- teacher's student view: the student screens, with nothing written to Firestore
  const dbState = () => p.evaluate(async () => {
    const { db, f } = window.__fbTest;
    const all = async (c) => (await f.getDocs(f.collection(db, c))).docs.map((d) => d.id + ':' + JSON.stringify(d.data())).sort().join('|');
    const me = window.__fbTest.auth.currentUser.uid;
    const u = await f.getDoc(f.doc(db, 'users', me));
    const prog = await f.getDocs(f.collection(db, 'users', me, 'progress'));
    return { challenge: await all('challenge'), amendments: await all('amendments'), user: u.exists() ? JSON.stringify(u.data()) : '', progress: prog.size };
  });
  const before = await dbState();
  await p.click('#teacher-nav [data-act=student-view]'); await p.waitForTimeout(1200);
  ok('student view opens with the practice banner', await p.isVisible('#mock-banner') && !(await p.isVisible('#teacher-nav')));
  if (await p.$('#profile-form')) { await p.selectOption('#p-class', '51-PHY'); await p.click('#profile-form .btn'); await p.waitForTimeout(1000); }
  await closePops();
  ok('student view shows the student home and tab bar', (await p.isVisible('#tabbar')) && !!(await p.$('[data-act=start-all]')));
  await p.click('[data-act=start-all]'); await p.waitForTimeout(500);
  for (let i = 0; i < 3; i++) {
    const qc = await p.$('[data-act=qc]'); if (qc) await qc.click();
    await p.click('[data-act=conf]'); await p.waitForTimeout(200); await p.click('[data-act=next]'); await p.waitForTimeout(400); await closePops();
  }
  await p.click('[data-act=student-view-exit]'); await p.waitForTimeout(1500);
  ok('back to the teacher dashboard', (await p.innerText('main')).includes('Class dashboard') && !(await p.isVisible('#mock-banner')));
  const after = await dbState();
  ok('student view wrote nothing to Firestore', JSON.stringify(before) === JSON.stringify(after), JSON.stringify(before) === JSON.stringify(after) ? '' : JSON.stringify({ before, after }).slice(0, 400));
  ok('practice answers kept on the device only', await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('dsepc-mock-') && k.endsWith('-progress'))));
  console.log(`\n${pass} passed, ${fail} failed`); console.log('page errors:', errs);
  await b.close();
  process.exit(fail || errs.length ? 1 : 0);
})();
