// Preview mode only: a made-up class so the teacher dashboard has something to show.
// Never used once Firebase is configured.
(function () {
  function build() {
    const S = window.SRS;
    let seed = 20261104;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const now = Date.now();
    // A fixed made-up difficulty per card, so some cards stand out as hard on the dashboard.
    const difficulty = (id) => {
      let h = 0;
      for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997;
      return (h % 7) * 0.06;
    };
    const students = [];
    // made-up XP (about 13 per review) and boss wins for strong students
    const sampleXP = (activity, progress, ability) => {
      const xpDays = {};
      Object.entries(activity).forEach(([d, n]) => { xpDays[d] = n * 13; });
      const xpTotal = Object.values(xpDays).reduce((a, b) => a + b, 0);
      const boss = ability > 0.8 ? { heat: { best: 9, tries: 2, wonAt: now - 2 * S.DAY } } : {};
      return { xpTotal, xpDays, boss };
    };
    // made-up recent daily activity so the streak column has something to show
    const streaky = (activity, ability, now) => {
      const days = Math.floor(ability * 14 * rnd());
      for (let k = 0; k < days; k++) activity[window.Streak.dayKey(now - k * S.DAY)] = 5 + Math.floor(rnd() * 10);
      return activity;
    };
    const groups = ["51-PHY", "52-PHY"];
    for (let i = 0; i < 24; i++) {
      const ability = 0.25 + rnd() * 0.7;
      const progress = {};
      const activity = {};
      let last = 0;
      window.TOPICS.forEach((topic, u) => {
        // earlier units are further along
        const reach = Math.floor(topic.cards.length * Math.min(1, (0.1 + ability * rnd()) * (u === 0 ? 1.4 : u === 1 ? 0.8 : 0.4)));
        const cards = {};
        topic.cards.slice(0, reach).forEach((card) => {
          let s = null;
          let t = now - (3 + Math.floor(rnd() * 18)) * S.DAY;
          const tries = 1 + Math.floor(rnd() * 3);
          for (let k = 0; k < tries && t < now; k++) {
            const p = ability - difficulty(card.id) + rnd() * 0.3 - 0.15;
            // right or wrong, and how sure: some students are confidently wrong (misconceptions)
            const right = p + rnd() * 0.5 - 0.15 > 0.45;
            const sure = right ? rnd() < 0.7 : rnd() < 0.35;
            const g = S.groupOf(right, sure);
            const r = S.GROUP_RATING[g];
            s = S.schedule(s, r, t);
            s.group = g;
            s.history[s.history.length - 1].g = g;
            const q = s.qc || { right: 0, wrong: 0 };
            s.qc = { right: q.right + (right ? 1 : 0), wrong: q.wrong + (right ? 0 : 1), last: right };
            last = Math.max(last, t);
            const k = window.Streak.dayKey(t);
            activity[k] = (activity[k] || 0) + 1;
            t += (r === "again" ? 1 : s.interval) * S.DAY;
          }
          if (s) cards[card.id] = s;
        });
        progress[topic.id] = cards;
      });
      students.push({
        uid: "sample-" + i, name: "Sample student " + String(i + 1).padStart(2, "0"),
        email: "sample" + (i + 1) + "@example.edu.hk", class: groups[i % 2], classNo: Math.floor(i / 2) + 1,
        lastActive: last, progress, activity: streaky(activity, ability, now),
        ...sampleXP(activity, progress, ability)
      });
    }
    // Two students who signed in but never rated anything
    students.push({ uid: "sample-x1", name: "Sample student 25", email: "sample25@example.edu.hk", class: "51-PHY", classNo: 13, lastActive: now - 9 * S.DAY, progress: {} });
    students.push({ uid: "sample-x2", name: "Sample student 26", email: "sample26@example.edu.hk", class: "52-PHY", classNo: 13, lastActive: 0, progress: {} });
    return students;
  }
  window.SampleClass = { build };
})();
