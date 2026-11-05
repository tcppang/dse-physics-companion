// Sign-in and progress storage.
// With a Firebase config: Google sign-in (school domain + teacher list) + Firestore.
// Without one: preview mode, progress kept in this browser's localStorage, sample class for the teacher view.
//
// Firestore layout:
//   users/{uid}                    { name, email, class, classNo, lastActive, activity: { "2026-11-04": 12, ... } }
//   users/{uid}/progress/{topicId} { cards: { cardId: srs state }, updated }
//   roster/{email}                 { email, nameEn, nameZh, group, form, class, classNo, studentId }  (teacher uploads)
//   settings/roster                { count, updated }  tells students whether a list exists
//   settings/week                  { week, focus: { group: unitId }, goal: { group: xp } }  teacher's weekly settings
//   challenge/{week}_{group}       { week, group, xp, reviews }  class-challenge totals (each student adds their own XP)
//   users/{uid} also holds         xpTotal, xpDays: { day: xp }, boss: { unitId: { best, wonAt, tries } }
//   amendments/{uid}_{cardId}      { uid, cardId, topic, group, text, retryOk, at, status: pending|ok|redo, note, reviewedAt }
//                                  the student writes their correction; a teacher marks it OK or Redo
(function () {
  const cfg = window.APP_CONFIG;
  const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
  const lower = (list) => (list || []).map((e) => e.toLowerCase());

  function roleOf(email) {
    return lower(cfg.teacherEmails).includes((email || "").toLowerCase()) ? "teacher" : "student";
  }
  function emailAllowed(email) {
    email = (email || "").toLowerCase();
    return email.endsWith("@" + cfg.allowedDomain) || lower(cfg.extraAllowedEmails).includes(email) || roleOf(email) === "teacher";
  }
  const toMs = (ts) => (ts && ts.toMillis ? ts.toMillis() : typeof ts === "number" ? ts : 0);

  // ---------- Preview mode ----------
  // ns: prefix for the localStorage keys. The default keeps the keys preview mode has always used;
  // the teacher's student view uses its own prefix so its practice data stays separate.
  function localStore(ns) {
    const KEY = ns ? ns + "-progress" : "dsepc-progress-v1";
    const P = ns || "dsepc-preview";
    const USER_KEY = P + "-user";
    const PROFILE_KEY = P + "-profile";
    const ROSTER_KEY = P + "-roster";
    const ACT_KEY = P + "-activity";
    const FIRST_KEY = P + "-first-login";
    const GAME_KEY = P + "-game";
    const WEEK_KEY = P + "-week";
    const CHAL_KEY = P + "-challenge";
    const AMEND_KEY = P + "-amendments";
    let listener = () => {};
    const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch (e) { return fallback; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: lasts this visit only */ } };

    let data = read(KEY, {});
    let profile = read(PROFILE_KEY, null);
    let user = read(USER_KEY, null);
    let roster = read(ROSTER_KEY, []);
    let activity = read(ACT_KEY, {});

    return {
      mode: "preview",
      onUser(fn) { listener = fn; setTimeout(() => fn(user), 0); },
      async signIn(role = "student") {
        user = role === "teacher"
          ? { uid: "preview-teacher", name: "Preview Teacher", email: "teacher@" + cfg.allowedDomain, role: "teacher" }
          : { uid: "preview", name: "Preview Student", email: "student@" + cfg.allowedDomain, role: "student" };
        write(USER_KEY, user);
        listener(user);
      },
      async signOut() {
        user = null;
        try { localStorage.removeItem(USER_KEY); } catch (e) {}
        listener(null);
      },
      async getProfile() { return profile; },
      // Preview never blocks the preview student, so report no list.
      async getRosterEntry() { return { entry: null, rosterExists: false }; },
      async loadRoster() { return roster; },
      async loadActivity() { return { ...activity }; },
      async loadGame() { return read(GAME_KEY, { xpTotal: 0, xpDays: {}, boss: {} }); },
      async addXP(amount, { day, week, group, reviews = 0 }) {
        const g = read(GAME_KEY, { xpTotal: 0, xpDays: {}, boss: {} });
        g.xpTotal += amount; g.xpDays[day] = (g.xpDays[day] || 0) + amount; write(GAME_KEY, g);
        if (group) {
          const c = read(CHAL_KEY, {});
          const k = week + "_" + group;
          c[k] = { week, group, xp: ((c[k] || {}).xp || 0) + amount, reviews: ((c[k] || {}).reviews || 0) + reviews };
          write(CHAL_KEY, c);
        }
      },
      async saveBoss(unit, result) {
        const g = read(GAME_KEY, { xpTotal: 0, xpDays: {}, boss: {} });
        const b = g.boss[unit] || { best: 0, tries: 0 };
        g.boss[unit] = { best: Math.max(b.best || 0, result.score), tries: (b.tries || 0) + 1, wonAt: b.wonAt || (result.won ? Date.now() : 0), last: Date.now() };
        write(GAME_KEY, g);
      },
      async loadAmendments() { return read(AMEND_KEY, {}); },
      async saveAmendment(cardId, a) {
        const all = read(AMEND_KEY, {});
        all[cardId] = { ...a, uid: "preview", cardId, status: "pending", at: Date.now(), note: "", reviewedAt: 0 };
        write(AMEND_KEY, all);
        return all[cardId];
      },
      // Teacher view in preview: this device's amendments plus a few made-up ones to show the workflow.
      async loadAllAmendments() {
        const mine = Object.values(read(AMEND_KEY, {}));
        const t = window.TOPICS[0].cards, now = Date.now();
        const sample = [
          { uid: "sample-3", cardId: t[2].id, topic: "heat", group: "ic", retryOk: true, status: "pending", at: now - 3600e3,
            text: "I thought internal energy was only the kinetic energy. It is the total KE plus PE of all the particles." },
          { uid: "sample-8", cardId: t[10].id, topic: "heat", group: "ih", retryOk: false, status: "pending", at: now - 7200e3, text: "water is good" },
          { uid: "sample-5", cardId: t[5].id, topic: "heat", group: "ic", retryOk: true, status: "ok", at: now - 86400e3, reviewedAt: now - 40000e3, note: "Good correction.",
            text: "The bigger object can have more internal energy even at a lower temperature because it has more particles." }
        ];
        const reviewed = read(AMEND_KEY + "-reviews", {});
        return [...mine, ...sample].map((a) => ({ ...a, ...(reviewed[a.uid + "_" + a.cardId] || {}) }));
      },
      async reviewAmendment(uid, cardId, status, note) {
        if (uid === "preview") {
          const all = read(AMEND_KEY, {});
          if (all[cardId]) { all[cardId] = { ...all[cardId], status, note, reviewedAt: Date.now() }; write(AMEND_KEY, all); }
        } else {
          const r = read(AMEND_KEY + "-reviews", {}); r[uid + "_" + cardId] = { status, note, reviewedAt: Date.now() }; write(AMEND_KEY + "-reviews", r);
        }
      },
      async loadWeek(week) { const w = read(WEEK_KEY, null); return w && w.week === week ? w : { week, focus: {}, goal: {} }; },
      async saveWeek(w) { write(WEEK_KEY, w); },
      // Preview: the other groups' totals are made up so the race has something to show.
      async loadChallenge(week, groups) {
        const c = read(CHAL_KEY, {});
        const out = {};
        (groups || []).forEach((g, i) => {
          let h = 0; for (const ch of week + g) h = (h * 31 + ch.charCodeAt(0)) % 9973;
          out[g] = { group: g, week, xp: 600 + (h % 2400), reviews: 40 + (h % 160), sample: true };
        });
        Object.values(c).filter((x) => x.week === week).forEach((x) => {
          out[x.group] = { ...x, xp: x.xp + (out[x.group] ? out[x.group].xp : 0), reviews: x.reviews + (out[x.group] ? out[x.group].reviews : 0) };
        });
        return out;
      },
      // { at: time of the first sign-in, first: true if that is right now }
      async firstLogin() {
        const at = read(FIRST_KEY, 0);
        if (at) return { at, first: false };
        const now = Date.now(); write(FIRST_KEY, now);
        return { at: now, first: true };
      },
      async bumpActivity(day) { activity[day] = (activity[day] || 0) + 1; write(ACT_KEY, activity); },
      async saveRoster(entries) { roster = entries; write(ROSTER_KEY, roster); },
      async saveProfile(p) { profile = { ...(profile || {}), ...p }; write(PROFILE_KEY, profile); },
      async loadTopic(topicId) { return { ...(data[topicId] || {}) }; },
      async saveCard(topicId, cardId, state) {
        data[topicId] = { ...(data[topicId] || {}), [cardId]: state };
        write(KEY, data);
      },
      async resetTopic(topicId) { delete data[topicId]; write(KEY, data); },
      async loadClassData() {
        // With an uploaded list, show those students (no made-up progress against real names).
        const students = roster.length ? [] : (window.SampleClass ? window.SampleClass.build() : []);
        // Include this device's own preview-student progress as one real row.
        const updated = Math.max(0, ...Object.values(data).flatMap((cards) => Object.values(cards).map((s) => s.last || 0)));
        students.push({
          uid: "preview", name: "Preview Student (this device)", email: "student@" + cfg.allowedDomain,
          class: (profile && profile.class) || "51-PHY", classNo: (profile && profile.classNo) || 0,
          lastActive: updated, progress: data, activity, firstLogin: read(FIRST_KEY, 0),
          ...read(GAME_KEY, { xpTotal: 0, xpDays: {}, boss: {} })
        });
        return { students, roster, sample: !roster.length, preview: true };
      }
    };
  }

  // ---------- Firebase mode ----------
  function firebaseStore() {
    let fb = null;
    async function load() {
      if (fb) return fb;
      const [appMod, authMod, fsMod] = await Promise.all([
        import(FB + "firebase-app.js"),
        import(FB + "firebase-auth.js"),
        import(FB + "firebase-firestore.js")
      ]);
      const app = appMod.initializeApp(cfg.firebase);
      const auth = authMod.getAuth(app);
      let db;
      try {
        // Offline cache: iPads on patchy Wi-Fi keep working and sync later.
        db = fsMod.initializeFirestore(app, { localCache: fsMod.persistentLocalCache() });
      } catch (e) {
        db = fsMod.getFirestore(app);
      }
      fb = { auth, db, a: authMod, f: fsMod };
      // Tests only: point the app at local Firebase emulators (never set on the real site).
      if (cfg.useEmulators) {
        authMod.connectAuthEmulator(auth, cfg.useEmulators.auth, { disableWarnings: true });
        fsMod.connectFirestoreEmulator(db, cfg.useEmulators.firestoreHost, cfg.useEmulators.firestorePort);
        window.__fbTest = fb;
      }
      return fb;
    }

    let user = null;
    return {
      mode: "firebase",
      onUser(fn) {
        load().then(({ auth, a, db, f }) => {
          a.onAuthStateChanged(auth, async (u) => {
            if (!u) { user = null; return fn(null); }
            if (!emailAllowed(u.email)) {
              await a.signOut(auth);
              user = null;
              return fn(null, "Please sign in with your school account (@" + cfg.allowedDomain + "). " + u.email + " is not allowed.");
            }
            user = { uid: u.uid, name: u.displayName || u.email, email: u.email, role: roleOf(u.email) };
            f.setDoc(f.doc(db, "users", u.uid), {
              name: user.name, email: user.email, lastActive: f.serverTimestamp()
            }, { merge: true }).catch(() => {});
            fn(user);
          });
        }).catch(() => fn(null, "Could not reach the sign-in service. Check your internet connection and reload."));
      },
      async signIn() {
        const { auth, a } = await load();
        const provider = new a.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });
        try {
          await a.signInWithPopup(auth, provider);
        } catch (e) {
          if (e.code === "auth/popup-blocked") return a.signInWithRedirect(auth, provider);
          if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
          throw e;
        }
      },
      async signOut() {
        const { auth, a } = await load();
        await a.signOut(auth);
      },
      async getProfile() {
        const { db, f } = await load();
        const snap = await f.getDoc(f.doc(db, "users", user.uid));
        const d = snap.exists() ? snap.data() : {};
        return d.class ? { class: d.class, classNo: d.classNo } : null;
      },
      async saveProfile(p) {
        const { db, f } = await load();
        await f.setDoc(f.doc(db, "users", user.uid), p, { merge: true });
      },
      async firstLogin() {
        const { db, f } = await load();
        const snap = await f.getDoc(f.doc(db, "users", user.uid));
        const at = snap.exists() ? toMs(snap.data().firstLogin) : 0;
        if (at) return { at, first: false };
        await f.setDoc(f.doc(db, "users", user.uid), { firstLogin: f.serverTimestamp() }, { merge: true });
        return { at: Date.now(), first: true };
      },
      async loadGame() {
        const { db, f } = await load();
        const d = (await f.getDoc(f.doc(db, "users", user.uid))).data() || {};
        const boss = {};
        Object.entries(d.boss || {}).forEach(([u, b]) => { boss[u] = { ...b, wonAt: toMs(b.wonAt) }; });
        return { xpTotal: d.xpTotal || 0, xpDays: d.xpDays || {}, boss };
      },
      // XP for this student, and the same XP added to their group's class-challenge total.
      async addXP(amount, { day, week, group, reviews = 0 }) {
        const { db, f } = await load();
        const jobs = [f.setDoc(f.doc(db, "users", user.uid), { xpTotal: f.increment(amount), xpDays: { [day]: f.increment(amount) } }, { merge: true })];
        if (group) jobs.push(f.setDoc(f.doc(db, "challenge", week + "_" + group), { week, group, xp: f.increment(amount), reviews: f.increment(reviews) }, { merge: true }));
        await Promise.all(jobs);
      },
      async saveBoss(unit, result) {
        const { db, f } = await load();
        const cur = ((await f.getDoc(f.doc(db, "users", user.uid))).data() || {}).boss || {};
        const b = cur[unit] || {};
        await f.setDoc(f.doc(db, "users", user.uid), { boss: { [unit]: {
          best: Math.max(b.best || 0, result.score), tries: f.increment(1), last: f.serverTimestamp(),
          ...(result.won && !b.wonAt ? { wonAt: f.serverTimestamp() } : {})
        } } }, { merge: true });
      },
      async loadAmendments() {
        const { db, f } = await load();
        const snap = await f.getDocs(f.query(f.collection(db, "amendments"), f.where("uid", "==", user.uid)));
        const out = {};
        snap.forEach((d) => { const a = d.data(); out[a.cardId] = { ...a, at: toMs(a.at), reviewedAt: toMs(a.reviewedAt) }; });
        return out;
      },
      async saveAmendment(cardId, a) {
        const { db, f } = await load();
        const data = { uid: user.uid, cardId, topic: a.topic, group: a.group, text: a.text, retryOk: !!a.retryOk, status: "pending", at: f.serverTimestamp() };
        await f.setDoc(f.doc(db, "amendments", user.uid + "_" + cardId), data);
        return { ...data, at: Date.now(), note: "", reviewedAt: 0 };
      },
      async loadAllAmendments() {
        const { db, f } = await load();
        const snap = await f.getDocs(f.collection(db, "amendments"));
        return snap.docs.map((d) => { const a = d.data(); return { ...a, at: toMs(a.at), reviewedAt: toMs(a.reviewedAt) }; });
      },
      async reviewAmendment(uid, cardId, status, note) {
        const { db, f } = await load();
        await f.updateDoc(f.doc(db, "amendments", uid + "_" + cardId), { status, note: note || "", reviewedAt: f.serverTimestamp() });
      },
      async loadWeek(week) {
        const { db, f } = await load();
        const snap = await f.getDoc(f.doc(db, "settings", "week"));
        const w = snap.exists() ? snap.data() : null;
        return w && w.week === week ? { week, focus: w.focus || {}, goal: w.goal || {} } : { week, focus: {}, goal: {} };
      },
      async saveWeek(w) {
        const { db, f } = await load();
        await f.setDoc(f.doc(db, "settings", "week"), { week: w.week, focus: w.focus, goal: w.goal, updated: f.serverTimestamp() });
      },
      async loadChallenge(week) {
        const { db, f } = await load();
        const snap = await f.getDocs(f.query(f.collection(db, "challenge"), f.where("week", "==", week)));
        const out = {};
        snap.forEach((d) => { const x = d.data(); out[x.group] = x; });
        return out;
      },
      async loadActivity() {
        const { db, f } = await load();
        const snap = await f.getDoc(f.doc(db, "users", user.uid));
        return (snap.exists() && snap.data().activity) || {};
      },
      // One more card rated today. increment() adds up correctly even after working offline.
      async bumpActivity(day) {
        const { db, f } = await load();
        await f.setDoc(f.doc(db, "users", user.uid), { activity: { [day]: f.increment(1) } }, { merge: true });
      },
      async getRosterEntry() {
        const { db, f } = await load();
        const [entry, settings] = await Promise.all([
          f.getDoc(f.doc(db, "roster", user.email.toLowerCase())),
          f.getDoc(f.doc(db, "settings", "roster"))
        ]);
        return { entry: entry.exists() ? entry.data() : null, rosterExists: settings.exists() && (settings.data().count || 0) > 0 };
      },
      async loadRoster() {
        const { db, f } = await load();
        const snap = await f.getDocs(f.collection(db, "roster"));
        return snap.docs.map((d) => d.data());
      },
      // Replace the whole list: write every entry, delete anyone no longer on it.
      async saveRoster(entries) {
        const { db, f } = await load();
        const existing = await f.getDocs(f.collection(db, "roster"));
        const keep = new Set(entries.map((e) => e.email));
        const ops = [];
        existing.forEach((d) => { if (!keep.has(d.id)) ops.push((b) => b.delete(d.ref)); });
        entries.forEach((e) => ops.push((b) => b.set(f.doc(db, "roster", e.email), e)));
        for (let i = 0; i < ops.length; i += 400) {
          const batch = f.writeBatch(db);
          ops.slice(i, i + 400).forEach((op) => op(batch));
          await batch.commit();
        }
        await f.setDoc(f.doc(db, "settings", "roster"), { count: entries.length, updated: f.serverTimestamp() });
      },
      async loadTopic(topicId) {
        const { db, f } = await load();
        const snap = await f.getDoc(f.doc(db, "users", user.uid, "progress", topicId));
        return snap.exists() ? (snap.data().cards || {}) : {};
      },
      async saveCard(topicId, cardId, state) {
        const { db, f } = await load();
        await f.setDoc(f.doc(db, "users", user.uid, "progress", topicId), {
          cards: { [cardId]: state }, updated: f.serverTimestamp()
        }, { merge: true });
      },
      async resetTopic(topicId) {
        const { db, f } = await load();
        await f.deleteDoc(f.doc(db, "users", user.uid, "progress", topicId));
      },
      // Teacher only (enforced by firestore.rules): every student's profile and progress.
      async loadClassData() {
        const { db, f } = await load();
        const [users, progress, roster] = await Promise.all([
          f.getDocs(f.collection(db, "users")),
          f.getDocs(f.collectionGroup(db, "progress")),
          f.getDocs(f.collection(db, "roster"))
        ]);
        const byUid = {};
        users.forEach((d) => {
          const u = d.data();
          if (roleOf(u.email) === "teacher") return;
          byUid[d.id] = { uid: d.id, name: u.name || u.email, email: u.email, class: u.class || "", classNo: u.classNo || 0, lastActive: toMs(u.lastActive), firstLogin: toMs(u.firstLogin) || toMs(u.lastActive), progress: {}, activity: u.activity || {},
            xpTotal: u.xpTotal || 0, xpDays: u.xpDays || {}, boss: Object.fromEntries(Object.entries(u.boss || {}).map(([k, b]) => [k, { ...b, wonAt: toMs(b.wonAt) }])) };
        });
        progress.forEach((d) => {
          const uid = d.ref.parent.parent.id;
          const s = byUid[uid];
          if (!s) return;
          s.progress[d.id] = d.data().cards || {};
          s.lastActive = Math.max(s.lastActive, toMs(d.data().updated));
        });
        return { students: Object.values(byUid), roster: roster.docs.map((d) => d.data()), sample: false };
      }
    };
  }

  window.Store = cfg.firebase ? firebaseStore() : localStore();

  // Student view for teachers: the student screens backed by practice storage on this device only.
  // Nothing is written to Firestore, so no student record, amendment queue or class challenge changes.
  // The teacher's real weekly settings and class-challenge totals are read (read-only) so the screens look real.
  window.MockStore = function (teacherUid) {
    const ns = "dsepc-mock-" + String(teacherUid || "teacher").replace(/[^A-Za-z0-9_-]/g, "");
    const s = localStore(ns);
    const real = window.Store;
    s.mode = "mock";
    s.loadWeek = (week) => real.loadWeek(week);
    s.loadChallenge = (week, groups) => real.loadChallenge(week, groups);
    s.loadRoster = async () => [];
    s.clear = () => {
      try { Object.keys(localStorage).filter((k) => k.startsWith(ns + "-")).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
    };
    return s;
  };
})();
