// Badges students can collect. Each one is worked out from saved progress and daily
// activity, so nothing extra is stored and badges appear on every device.
(function (root) {
  const S = root.SRS, St = root.Streak;

  // A badge: id (stable), cat (colour group), title, desc, glyph (short text on the medal),
  // value(ctx) → number reached so far, goal → number needed.
  function defs(topics) {
    const total = topics.reduce((a, t) => a + t.cards.length, 0);
    const formulas = topics.reduce((a, t) => a + t.cards.filter((c) => c.kind === "formula").length, 0);
    const list = [];
    list.push({ id: "first-login", cat: "start", title: "First login", glyph: "", goal: 1,
      desc: "Open the app for the first time. Welcome!", value: (c) => (c.firstLogin ? 1 : 0) });
    const streak = [[3, "3-day streak"], [7, "One week"], [14, "Two weeks"], [30, "30 days"], [50, "50 days"], [100, "100 days"]];
    streak.forEach(([n, title]) => list.push({ id: "streak-" + n, cat: "streak", title, glyph: String(n), goal: n,
      desc: `Reach your daily goal ${n} days in a row.`, value: (c) => c.streak.best }));
    [[1, "First mastered", "Master your first card."], [10, "10 mastered", "Master 10 cards."], [25, "25 mastered", "Master 25 cards."],
     [50, "50 mastered", "Master 50 cards."], [100, "100 mastered", "Master 100 cards."], [200, "200 mastered", "Master 200 cards."],
     [total, "Whole syllabus", `Master all ${total} cards.`]].forEach(([n, title, desc]) =>
      list.push({ id: n === total ? "mastered-all" : "mastered-" + n, cat: "mastery", title, desc, glyph: n === total ? "★" : String(n), goal: n, value: (c) => c.mastered }));
    topics.forEach((t) => {
      const need = Math.ceil(t.cards.length * 0.8);
      list.push({ id: "unit-" + t.id, cat: "unit", title: t.title, glyph: "80%", goal: need,
        desc: `Master 80% of ${t.title} (${need} of ${t.cards.length} cards).`, value: (c) => c.unitMastered[t.id] || 0 });
    });
    [[5, "Formula starter"], [20, "Formula builder"], [formulas, "Formula ace"]].forEach(([n, title]) =>
      list.push({ id: n === formulas ? "formula-all" : "formula-" + n, cat: "formula", title, glyph: "f", goal: n,
        desc: n === formulas ? `Master all ${formulas} formula cards.` : `Master ${n} formula cards.`, value: (c) => c.formulaMastered }));
    [[10, "Sharp eye"], [50, "Quick thinker"], [200, "Quick-check pro"]].forEach(([n, title]) =>
      list.push({ id: "qc-" + n, cat: "qc", title, glyph: "✓", goal: n, desc: `Get ${n} quick checks right.`, value: (c) => c.qcRight }));
    [[50, "Getting going"], [250, "Hard worker"], [1000, "Unstoppable"]].forEach(([n, title]) =>
      list.push({ id: "reviews-" + n, cat: "effort", title, glyph: String(n), goal: n, desc: `Review cards ${n} times.`, value: (c) => c.reviews }));
    topics.forEach((t) => list.push({ id: "boss-" + t.id, cat: "boss", title: `${t.title} boss`, glyph: "", goal: 1,
      desc: `Defeat the ${t.title} boss battle.`, value: (c) => (c.boss[t.id] && c.boss[t.id].wonAt ? 1 : 0) }));
    [[1, "First amendment", "Write your first correction of a mistake."], [10, "Corrector", "Amend 10 mistakes."], [50, "Master corrector", "Amend 50 mistakes."]].forEach(([n, title, desc]) =>
      list.push({ id: "amend-" + n, cat: "amend", title, desc, glyph: String(n), goal: n, value: (c) => c.amended }));
    list.push({ id: "explorer", cat: "extra", title: "Explorer", glyph: "5", goal: topics.length,
      desc: `Try at least one card in all ${topics.length} units.`, value: (c) => c.unitsTried });
    list.push({ id: "comeback", cat: "extra", title: "Comeback", glyph: "↺", goal: 1,
      desc: "Come back and reach your daily goal after 7 or more days away.", value: (c) => c.comebacks });
    return list;
  }

  // extra.firstLogin: time of the student's first sign-in (0 or missing = never signed in)
  function context(progress, activity, topics, goal, now, extra) {
    const c = { mastered: 0, formulaMastered: 0, qcRight: 0, reviews: 0, unitMastered: {}, unitsTried: 0, comebacks: 0, firstLogin: (extra && extra.firstLogin) || 0, boss: (extra && extra.boss) || {}, amended: (extra && extra.amended) || 0 };
    topics.forEach((t) => {
      const cards = (progress || {})[t.id] || {};
      let tried = false, m = 0;
      t.cards.forEach((card) => {
        const s = cards[card.id];
        if (!s) return;
        tried = true;
        if (S.status(s) === "mastered") { m++; if (card.kind === "formula") c.formulaMastered++; }
        if (s.qc) c.qcRight += s.qc.right;
        c.reviews += (s.history || []).length;
      });
      c.unitMastered[t.id] = m;
      c.mastered += m;
      if (tried) c.unitsTried++;
    });
    // a "comeback": a goal day reached after a gap of 7 or more days with no goal day
    const goalDays = Object.keys(activity || {}).filter((k) => activity[k] >= goal).sort();
    for (let i = 1; i < goalDays.length; i++) {
      if (St.nextDay(goalDays[i - 1], 8) <= goalDays[i]) c.comebacks++;
    }
    c.streak = St.compute(activity, goal, now);
    return c;
  }

  function evaluate(progress, activity, topics, goal, now, extra) {
    const ctx = context(progress, activity, topics, goal, now, extra);
    return defs(topics).map((b) => {
      const v = Math.min(b.value(ctx), b.goal);
      return { id: b.id, cat: b.cat, title: b.title, desc: b.desc, glyph: b.glyph, goal: b.goal, value: v, earned: v >= b.goal };
    });
  }

  const CAT_LABEL = { start: "Getting started", streak: "Streaks", mastery: "Cards mastered", unit: "Units", formula: "Formulas", boss: "Boss battles", amend: "Amendments", qc: "Quick checks", effort: "Effort", extra: "Special" };
  const api = { evaluate, CAT_LABEL };
  root.Badges = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
