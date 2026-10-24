// Run with: node test-srs.js
const S = require("./public/js/srs.js");
const assert = require("assert");
const t0 = new Date(2026, 9, 1, 10, 0).getTime();

let s = S.schedule(null, "good", t0);
assert.equal(s.interval, 2); assert.equal(S.status(s), "reviewing");
s = S.schedule(s, "good", t0 + 2 * S.DAY);
assert.equal(s.interval, 5); assert.equal(S.status(s), "mastered");
s = S.schedule(s, "again", t0 + 7 * S.DAY);
assert.equal(S.status(s), "learning"); assert.equal(s.due, t0 + 7 * S.DAY + 10 * S.MIN);
assert.ok(S.isDue(s, t0 + 7 * S.DAY));

// Two Good ratings on the same day do not count as mastered
let x = S.schedule(null, "good", t0);
x = S.schedule(x, "good", t0 + 60 * S.MIN);
assert.equal(S.status(x), "reviewing");

// Easy grows faster than Good, Hard slower
const base = S.schedule(S.schedule(null, "good", t0), "good", t0 + 2 * S.DAY);
const h = S.schedule(base, "hard", t0 + 7 * S.DAY).interval;
const g = S.schedule(base, "good", t0 + 7 * S.DAY).interval;
const e = S.schedule(base, "easy", t0 + 7 * S.DAY).interval;
assert.ok(h < g && g < e, `${h} ${g} ${e}`);
assert.equal(S.status(null), "new");
console.log("srs tests passed", { hard: h, good: g, easy: e });
