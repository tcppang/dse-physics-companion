// Daily streak, Duolingo style.
// A day counts when the student rates at least `goal` cards that day (local time).
// Every 7 days in a row earns a streak saver (max 2); a saver is used up automatically
// on a missed day so the streak survives. Everything is worked out from the
// per-day counts alone ({ "2026-11-04": 12, ... }), so nothing else needs saving.
(function (root) {
  const MAX_SAVERS = 2;
  const EARN_EVERY = 7;
  const MILESTONES = [7, 14, 30, 50, 100, 150, 200, 365];

  function dayKey(t) {
    const d = new Date(t);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function nextDay(key, n = 1) {
    const [y, m, d] = key.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d + n, 12).getTime());
  }

  function compute(activity, goal, now) {
    activity = activity || {};
    const today = dayKey(now);
    const state = {};
    let streak = 0, best = 0, savers = 0;
    const active = Object.keys(activity).filter((k) => activity[k] > 0 && k < today).sort();
    if (active.length) {
      for (let d = active[0]; d < today; d = nextDay(d)) {
        const n = activity[d] || 0;
        if (n >= goal) {
          streak++;
          state[d] = "done";
          if (streak % EARN_EVERY === 0) savers = Math.min(MAX_SAVERS, savers + 1);
        } else if (streak > 0 && savers > 0) {
          savers--;
          state[d] = "saved";
        } else {
          state[d] = n > 0 ? "partial" : streak > 0 ? "missed" : "none";
          streak = 0;
        }
        best = Math.max(best, streak);
      }
    }
    const todayCount = activity[today] || 0;
    const todayDone = todayCount >= goal;
    const current = streak + (todayDone ? 1 : 0);
    if (todayDone && current % EARN_EVERY === 0) savers = Math.min(MAX_SAVERS, savers + 1);
    best = Math.max(best, current);
    state[today] = todayDone ? "done" : "today";

    const week = [];
    for (let i = 6; i >= 0; i--) {
      const k = nextDay(today, -i);
      const [y, m, d] = k.split("-").map(Number);
      week.push({ key: k, label: "SMTWTFS"[new Date(y, m - 1, d, 12).getDay()], state: state[k] || "none" });
    }
    return {
      current, best, savers, goal, todayCount, todayDone,
      atRisk: !todayDone && streak > 0,       // a streak that ends if nothing is done today
      kept: streak,                           // streak carried into today
      week,
      nextMilestone: MILESTONES.find((m) => m > current) || null
    };
  }

  const api = { compute, dayKey, nextDay, MILESTONES, MAX_SAVERS, EARN_EVERY };
  root.Streak = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
