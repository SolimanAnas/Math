"use strict";

const assert = require("node:assert/strict");
const P = require("../js/practice.js");
const { fromFact } = require("../js/questions.js");

// Every table gives a full round of real facts from that table.
for (const table of [...P.TABLES, "mix"]) {
  const round = P.makeRound(table, {}, P.ROUND);
  assert.equal(round.length, P.ROUND);
  round.forEach(([a, b]) => {
    if (table !== "mix")
      assert.ok(a === table || b === table, `${a} × ${b} is in the ${table} table`);
    else assert.ok(a <= 10 && b <= 10);
  });
}

// Questions built from a fact have the right answer among four different choices.
for (let a = 1; a <= 12; a++) {
  for (let b = 1; b <= 12; b++) {
    const q = fromFact("mul", a, b);
    assert.equal(q.answer, a * b);
    assert.deepEqual(q.tokens, [a, "×", b, "=", "?"]);
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4);
    assert.ok(q.choices.includes(a * b));
    q.choices.forEach((c) => assert.ok(Number.isInteger(c) && c >= 0));
  }
}

// A miss or a slow answer asks again; a quick right answer does not.
const stats = {};
assert.equal(P.record(stats, 8, 7, false, 3000), true);
assert.equal(P.record(stats, 7, 8, true, P.SLOW_MS + 1), true);
assert.equal(P.record(stats, 3, 4, true, 1500), false);
assert.deepEqual(stats["7x8"], { right: 1, wrong: 1, slow: 1 });
assert.deepEqual(P.toWork(stats), [[7, 8]]);

// A fact that was missed many times comes up far more often than the others.
const hard = { "7x8": { right: 0, wrong: 6, slow: 0 } };
let seen = 0;
for (let n = 0; n < 200; n++) {
  seen += P.makeRound(7, hard, 1).filter(([a, b]) => a * b === 56).length;
}
assert.ok(seen > 40, `7 × 8 came up ${seen} times in 200 one-fact rounds`);

console.log("practice: rounds, questions and weak-fact weighting passed");
