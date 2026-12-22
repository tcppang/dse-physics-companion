// Run with: node test-game.js
const S = require("./public/js/srs.js");
const St = require("./public/js/streak.js");
const G = require("./public/js/game.js");
const assert = require("assert");
global.window = {}; require("./public/js/content/cards.js"); const TOPICS = window.TOPICS;

// levels
assert.deepEqual([0, 99, 100, 299, 300, 1000, 19000].map((x) => G.level(x).level), [1, 1, 2, 2, 3, 5, 20]);
assert.equal(G.level(0).title, "Newcomer"); assert.equal(G.level(300).title, "Lab Assistant"); assert.equal(G.level(19000).title, "Nobel Laureate");
assert.equal(G.level(150).toNext, 150);
assert.equal(G.reviewXP(true, true), 20); assert.equal(G.reviewXP(false, false), 10);

// weeks: Wednesday 4 Nov 2026 belongs to the week starting Monday 2 Nov
const wed = new Date(2026, 10, 4, 15).getTime();
assert.equal(G.weekKey(wed), "w2026-11-02");
assert.equal(G.weekKey(new Date(2026, 10, 8, 23).getTime()), "w2026-11-02");   // Sunday
assert.equal(G.weekKey(new Date(2026, 10, 9, 1).getTime()), "w2026-11-09");    // next Monday
assert.equal(G.weekDays(wed)[0], "2026-11-02");

// quests: 3 per week, progress from this week's history only
const heat = {};
TOPICS[0].cards.slice(0, 12).forEach((c, i) => {
  let s = S.schedule(null, "good", wed - 9 * S.DAY);                 // last week: does not count
  s = S.schedule(s, "good", wed - S.DAY);                            // this week
  s.history[s.history.length - 1].q = i < 7 ? 1 : 0;
  heat[c.id] = s;
});
const activity = { "2026-11-02": 6, "2026-11-03": 7, "2026-11-04": 2 };
let qs = G.quests({ progress: { heat }, activity, topics: TOPICS, goal: 5, now: wed, focus: "", boss: {} });
assert.equal(qs.length, 3);
assert.equal(qs[0].id, "days4"); assert.equal(qs[0].value, 2);
assert.equal(qs[1].unit, "heat"); assert.equal(qs[1].value, 12);       // weakest started unit = heat
qs = G.quests({ progress: { heat }, activity, topics: TOPICS, goal: 5, now: wed, focus: "wave", boss: {} });
assert.equal(qs[1].unit, "wave"); assert.equal(qs[1].value, 0); assert.ok(qs[1].desc.includes("teacher"));
const st = G.weekStats({ progress: { heat }, activity, topics: TOPICS, goal: 5, now: wed, boss: { heat: { wonAt: wed } } });
assert.equal(st.reviews, 12); assert.equal(st.qcRight, 7); assert.equal(st.newMastered, 12); assert.equal(st.bossWins, 1);

// boss: unlock at 60 % mastered, 10 questions, seen cards first, options shuffled but complete
const t = TOPICS[0];
assert.equal(G.bossStatus(t, { heat }).unlocked, false);
assert.equal(G.bossStatus(t, { heat }).need, Math.ceil(t.cards.length * 0.6));
const qq = G.bossQuestions(t, { heat });
assert.equal(qq.length, 10);
assert.ok(qq.every((q) => heat[q.card.id]), "seen cards come first");
assert.ok(qq.every((q) => q.order.slice().sort().join() === q.card.qc.options.map((_, i) => i).join()));

// quick-check options: every order is complete, the right answer is not stuck in one place, True / False stays put
assert.equal(G.optionOrder(["True", "False"]).join(), "0,1");
const first = [0, 0, 0];
for (let i = 0; i < 3000; i++) { const o = G.optionOrder(["a", "b", "c"]); assert.equal(o.slice().sort().join(), "0,1,2"); first[o[0]]++; }
assert.ok(first.every((n) => n > 850 && n < 1150), "each option comes first about a third of the time: " + first);
console.log("game tests passed");
