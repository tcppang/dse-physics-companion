// Game rules: XP and levels, weekly quests, class challenge week keys, boss battles.
// Pure functions only; app.js does the saving and the screens.
(function (root) {
  const S = root.SRS, St = root.Streak;

  // ---------- XP and levels ----------
  const XP = { review: 10, quickCheck: 5, dueReview: 5, dailyGoal: 20, quest: 50, boss: 100 };
  const reviewXP = (qcRight, wasDue) => XP.review + (qcRight ? XP.quickCheck : 0) + (wasDue ? XP.dueReview : 0);

  // Level n needs 50·n·(n−1) XP in total: L2 100, L3 300, L4 600, L5 1000, L10 4500, L20 19000.
  const needFor = (n) => 50 * n * (n - 1);
  const TITLES = [[1, "Newcomer"], [3, "Lab Assistant"], [5, "Experimenter"], [8, "Researcher"], [11, "Lecturer"], [15, "Professor"], [20, "Nobel Laureate"]];
  function level(xp) {
    xp = Math.max(0, xp || 0);
    let n = 1;
    while (needFor(n + 1) <= xp) n++;
    const title = TITLES.filter(([from]) => n >= from).pop()[1];
    const base = needFor(n), next = needFor(n + 1);
    return { level: n, title, xp, into: xp - base, span: next - base, toNext: next - xp };
  }

  // ---------- weeks (Monday to Sunday, local time) ----------
  function weekStart(now) {
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getTime();
  }
  const weekKey = (now) => "w" + St.dayKey(weekStart(now));          // e.g. "w2026-11-02"
  const weekDays = (now) => Array.from({ length: 7 }, (_, i) => St.nextDay(St.dayKey(weekStart(now)), i));
  const weekNumber = (now) => Math.floor(weekStart(now) / (7 * S.DAY));

  // ---------- weekly quests ----------
  // ctx: { progress, activity, topics, goal, now, focus (unit id or ""), boss: { unitId: { wonAt } } }
  function weekStats(ctx) {
    const from = weekStart(ctx.now);
    const days = weekDays(ctx.now);
    const st = { goalDays: days.filter((k) => (ctx.activity[k] || 0) >= ctx.goal).length, reviews: 0, unitReviews: {}, formulaReviews: 0, qcRight: 0, newMastered: 0 };
    ctx.topics.forEach((t) => {
      const cards = (ctx.progress || {})[t.id] || {};
      st.unitReviews[t.id] = 0;
      t.cards.forEach((card) => {
        const s = cards[card.id];
        if (!s) return;
        (s.history || []).forEach((h) => {
          if (h.t < from) return;
          st.reviews++; st.unitReviews[t.id]++;
          if (card.kind === "formula") st.formulaReviews++;
          if (h.q === 1) st.qcRight++;
        });
        const gd = s.goodDays || [];
        if (S.status(s) === "mastered" && gd.length >= 2 && gd.length < 5 && gd[1] >= days[0]) st.newMastered++;
      });
    });
    st.bossWins = Object.values(ctx.boss || {}).filter((b) => b && b.wonAt >= from).length;
    st.streak = St.compute(ctx.activity, ctx.goal, ctx.now).current;
    return st;
  }

  // the unit to focus on: the teacher's choice, else the weakest unit the student has started
  function focusUnit(ctx) {
    if (ctx.focus && ctx.topics.some((t) => t.id === ctx.focus)) return ctx.focus;
    let best = null;
    ctx.topics.forEach((t) => {
      const cards = (ctx.progress || {})[t.id] || {};
      const rated = Object.keys(cards).length;
      if (!rated) return;
      const m = t.cards.filter((c) => S.status(cards[c.id]) === "mastered").length / t.cards.length;
      if (!best || m < best.m) best = { id: t.id, m };
    });
    return best ? best.id : ctx.topics[0].id;
  }

  function quests(ctx) {
    const st = weekStats(ctx);
    const unit = ctx.topics.find((t) => t.id === focusUnit(ctx));
    const pool = [
      { id: "qc15", title: "Sharp shooter", desc: "Get 15 quick checks right this week.", value: st.qcRight, goal: 15 },
      { id: "master5", title: "New knowledge", desc: "Master 5 new cards this week.", value: st.newMastered, goal: 5 },
      { id: "formula10", title: "Formula drill", desc: "Review 10 formula cards this week.", value: st.formulaReviews, goal: 10 },
      { id: "streak5", title: "On fire", desc: "Reach a 5-day streak.", value: st.streak, goal: 5 },
      { id: "boss1", title: "Boss hunter", desc: "Defeat a boss this week.", value: st.bossWins, goal: 1 }
    ];
    const list = [
      { id: "days4", title: "Regular", desc: `Reach your daily goal on 4 days this week.`, value: st.goalDays, goal: 4 },
      { id: "unit25-" + unit.id, unit: unit.id, title: "Focus: " + unit.title, desc: `Review 25 cards in ${unit.title} this week${ctx.focus ? " (set by your teacher)" : ""}.`, value: st.unitReviews[unit.id] || 0, goal: 25 },
      pool[weekNumber(ctx.now) % pool.length]
    ];
    return list.map((q) => ({ ...q, value: Math.min(q.value, q.goal), done: q.value >= q.goal, xp: XP.quest }));
  }

  // ---------- boss battles ----------
  const BOSS = { questions: 10, toWin: 8, seconds: 20, unlock: 0.6 };
  function bossStatus(topic, progress) {
    const cards = (progress || {})[topic.id] || {};
    const mastered = topic.cards.filter((c) => S.status(cards[c.id]) === "mastered").length;
    const need = Math.ceil(topic.cards.length * BOSS.unlock);
    return { mastered, need, unlocked: mastered >= need };
  }
  const shuffle = (a, rnd = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // The order to show a quick check's options in, as indexes into options. True / False keeps its usual order.
  function optionOrder(options, rnd = Math.random) {
    const idx = options.map((_, i) => i);
    return options.join() === "True,False" ? idx : shuffle(idx, rnd);
  }
  // 10 quick checks from the unit, cards the student has already met first; option order shuffled.
  function bossQuestions(topic, progress, rnd = Math.random) {
    const cards = (progress || {})[topic.id] || {};
    const seen = shuffle(topic.cards.filter((c) => cards[c.id]), rnd), unseen = shuffle(topic.cards.filter((c) => !cards[c.id]), rnd);
    return [...seen, ...unseen].slice(0, BOSS.questions).map((card) => ({ card, order: optionOrder(card.qc.options, rnd) }));
  }

  const api = { XP, reviewXP, level, needFor, weekStart, weekKey, weekDays, weekStats, quests, focusUnit, BOSS, bossStatus, bossQuestions, optionOrder };
  root.Game = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
