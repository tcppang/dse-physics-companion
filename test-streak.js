// Run with: node test-streak.js
const St = require("./public/js/streak.js");
const assert = require("assert");
const now = new Date(2026, 10, 20, 15, 0).getTime();          // Fri 20 Nov 2026, 3 pm
const day = (n) => St.nextDay(St.dayKey(now), n);             // n days from today
const act = (map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [day(Number(k)), v]));

// nothing yet
let s = St.compute({}, 5, now);
assert.equal(s.current, 0); assert.equal(s.atRisk, false); assert.equal(s.todayDone, false);

// 3 days in a row including today
s = St.compute(act({ "-2": 5, "-1": 9, "0": 6 }), 5, now);
assert.equal(s.current, 3); assert.equal(s.todayDone, true); assert.equal(s.atRisk, false);

// 2 days before today, nothing yet today: streak kept but at risk
s = St.compute(act({ "-2": 5, "-1": 5, "0": 2 }), 5, now);
assert.equal(s.current, 2); assert.equal(s.atRisk, true); assert.equal(s.todayCount, 2);

// below the goal does not count
s = St.compute(act({ "-1": 4 }), 5, now);
assert.equal(s.current, 0);

// a missed day without savers resets the streak
s = St.compute(act({ "-4": 5, "-3": 5, "-1": 5 }), 5, now);
assert.equal(s.current, 1); assert.equal(s.best, 2);

// 7 days in a row earns a saver, which covers one missed day
const seven = {}; for (let i = -10; i <= -4; i++) seven[i] = 6;
s = St.compute(act({ ...seven, "-2": 6, "-1": 6 }), 5, now);   // day -3 missed, saver used
assert.equal(s.current, 9); assert.equal(s.savers, 0);
assert.equal(s.week.find((w) => w.key === day(-3)).state, "saved");

// two missed days with only one saver: streak broken
s = St.compute(act({ ...seven, "-1": 6 }), 5, now);
assert.equal(s.current, 1); assert.equal(s.best, 7);

// week strip: 7 entries ending today
assert.equal(s.week.length, 7); assert.equal(s.week[6].key, day(0)); assert.equal(s.week[6].label, "F");

// milestones
s = St.compute(act({ "-1": 5, "0": 5 }), 5, now);
assert.equal(s.nextMilestone, 7);
console.log("streak tests passed");
