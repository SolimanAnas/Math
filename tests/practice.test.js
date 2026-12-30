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

// Damaged stored stats count as zero instead of throwing or giving NaN.
for (const bad of [7, "x", null, {}, { right: "a", wrong: NaN }, []]) {
  const damaged = { "7x8": bad };
  assert.equal(P.makeRound(7, damaged, 20).length, 20);
  assert.ok(P.weight(damaged, 7, 8) >= 0.5);
  assert.deepEqual(P.toWork(damaged), []);
  assert.equal(P.record(damaged, 8, 7, false, 100), true);
  assert.deepEqual(damaged["7x8"], { right: 0, wrong: 1, slow: 0 });
}
const partial = { "7x8": { wrong: 2 } };
assert.equal(P.record(partial, 7, 8, true, 100), false);
assert.deepEqual(partial["7x8"], { right: 1, wrong: 2, slow: 0 });
assert.deepEqual(P.toWork({ "2x3": null, "7x8": { wrong: 1 }, "4x5": 5 }), [[7, 8]]);

// Invalid root values, especially arrays, must not silently lose new fact records.
for (const raw of [null, "", "null", "[]", "[{}]", "42", "true", '"bad"', "{broken"]) {
  const recovered = P.parseStats(raw);
  assert.deepEqual(recovered, {});
  P.record(recovered, 7, 8, true, 100);
  assert.deepEqual(P.parseStats(JSON.stringify(recovered)), {
    "7x8": { right: 1, wrong: 0, slow: 0 },
  });
}
const saved = { "7x8": { right: 4, wrong: 2, slow: 1 } };
assert.deepEqual(P.parseStats(JSON.stringify(saved)), saved);

console.log("practice: rounds, questions and weak-fact weighting passed");
