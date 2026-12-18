"use strict";
const assert = require("assert");
const RW = require("../js/rewards.js");

// Day keys and the day before, across month and year ends.
assert.strictEqual(RW.dayKey(new Date(2026, 0, 5)), "2026-01-05");
assert.strictEqual(RW.prevDay("2026-03-01"), "2026-02-28");
assert.strictEqual(RW.prevDay("2027-01-01"), "2026-12-31");

// The daily round is the same for a day, uses one table, and has ten different facts.
for (let d = 1; d <= 60; d++) {
  const key = RW.dayKey(new Date(2026, 11, d));
  const a = RW.dailyRound(key);
  assert.deepStrictEqual(a, RW.dailyRound(key));
  assert.strictEqual(a.length, RW.DAILY.size);
  const table = RW.dailyTable(key);
  assert.ok(RW.DAILY.tables.includes(table));
  const others = a.map(([x, y]) => {
    assert.ok(x === table || y === table, `${key}: ${x}x${y} not from ${table}`);
    return x === table ? y : x;
  });
  assert.strictEqual(new Set(others).size, RW.DAILY.size);
}
const tables = new Set();
for (let d = 1; d <= 40; d++) tables.add(RW.dailyTable(RW.dayKey(new Date(2026, 0, d))));
assert.ok(tables.size >= 4, "daily table varies");

// Stars per match.
assert.strictEqual(RW.matchStars({ mode: "practice", right: 0, wrong: 3 }), 0);
assert.strictEqual(RW.matchStars({ mode: "practice", right: 10, wrong: 10 }), 1);
assert.strictEqual(RW.matchStars({ mode: "practice", right: 17, wrong: 3 }), 2);
assert.strictEqual(RW.matchStars({ mode: "practice", right: 20, wrong: 0 }), 3);
assert.strictEqual(RW.matchStars({ mode: "solo", right: 5, won: true }), 3);
assert.strictEqual(RW.matchStars({ mode: "solo", right: 5, won: false }), 1);
assert.strictEqual(RW.matchStars({ mode: "solo", right: 0, won: false }), 0);
assert.strictEqual(RW.matchStars({ mode: "duo", players: [{ right: 3 }, { right: 0 }] }), 1);
assert.strictEqual(RW.matchStars({ mode: "duo", players: [{ right: 3 }, { right: 6 }] }), 2);

// Unlocks happen once, at the right totals.
const s = RW.fresh();
assert.deepStrictEqual(RW.award(s, 4), []);
assert.deepStrictEqual(RW.award(s, 1), ["cat"]);
assert.deepStrictEqual(RW.award(s, 15), ["penguin", "koala"]);
assert.ok(RW.isOpen("koala", s.stars) && !RW.isOpen("unicorn", s.stars) && RW.isOpen("fox", 0));
assert.strictEqual(RW.nextUnlock(s.stars).id, "unicorn");
assert.strictEqual(RW.nextUnlock(1000), null);

// Daily challenge: pass once a day, failed tries can be replayed, streaks.
const d = RW.fresh();
assert.strictEqual(RW.finishDaily(d, "2026-12-18", 7).stars, 0);
assert.strictEqual(d.done, "");
let r = RW.finishDaily(d, "2026-12-18", 9);
assert.strictEqual(r.stars, 3);
assert.strictEqual(d.streak, 1);
assert.strictEqual(RW.finishDaily(d, "2026-12-18", 10).already, true);
assert.strictEqual(d.stars, 3);
RW.finishDaily(d, "2026-12-19", 8);
assert.strictEqual(d.streak, 2);
assert.strictEqual(RW.streakNow(d, "2026-12-20"), 2);
assert.strictEqual(RW.streakNow(d, "2026-12-21"), 0);
RW.finishDaily(d, "2026-12-22", 10);
assert.strictEqual(d.streak, 1);

// Stored data is cleaned.
assert.deepStrictEqual(RW.sanitize({ stars: -3, done: "x", streak: "2" }), RW.fresh());
assert.deepStrictEqual(RW.sanitize({ stars: 9, done: "2026-12-18", streak: 2 }), {
  stars: 9,
  done: "2026-12-18",
  streak: 2,
});

console.log("rewards: stars, unlocks and daily challenge ok");
