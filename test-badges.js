// Run with: node test-badges.js
global.window = undefined;
const S = require("./public/js/srs.js");
const St = require("./public/js/streak.js");
const B = require("./public/js/badges.js");
const assert = require("assert");
global.window = {}; require("./public/js/content/cards.js"); const TOPICS = window.TOPICS;
const now = new Date(2026, 10, 20, 15).getTime();
const d = (n) => St.nextDay(St.dayKey(now), n);

let list = B.evaluate({}, {}, TOPICS, 5, now);
console.log(list.length, "badges:", list.map((b) => b.id).join(" "));
assert.equal(list.filter((b) => b.earned).length, 0);
assert.equal(new Set(list.map((b) => b.id)).size, list.length);

// master 12 heat cards (Confident on two different days) and get some quick checks right
const heat = {};
TOPICS[0].cards.slice(0, 12).forEach((c) => {
  let s = S.schedule(null, "good", now - 3 * S.DAY);
  s = S.schedule(s, "good", now);
  s.qc = { right: 1, wrong: 0, last: true };
  heat[c.id] = s;
});
const activity = { [d(-2)]: 6, [d(-1)]: 5, [d(0)]: 12, [d(-12)]: 5 };   // 3-day streak + a comeback
list = B.evaluate({ heat }, activity, TOPICS, 5, now, { firstLogin: now - 20 * S.DAY });
const got = list.filter((b) => b.earned).map((b) => b.id);
console.log("earned:", got.join(" "));
assert.ok(!B.evaluate({}, {}, TOPICS, 5, now).find((b) => b.id === "first-login").earned, "no first login before signing in");
for (const id of ["first-login", "streak-3", "mastered-1", "mastered-10", "qc-10", "comeback"]) assert.ok(got.includes(id), id);
assert.ok(!got.includes("streak-7") && !got.includes("mastered-25") && !got.includes("explorer"));
const unit = list.find((b) => b.id === "unit-heat");
console.log("unit-heat progress:", unit.value, "/", unit.goal);
console.log("badge tests passed");
