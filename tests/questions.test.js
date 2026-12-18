"use strict";

const assert = require("node:assert/strict");
const { generate } = require("../js/questions.js");

const LEVELS = ["easy", "medium", "hard", "expert"];
const OPS = ["add", "sub", "mul", "div"];
const APPLY = {
  "+": (a, b) => a + b,
  "−": (a, b) => a - b,
  "×": (a, b) => a * b,
  "÷": (a, b) => a / b,
};

let count = 0;
for (const level of LEVELS) {
  for (const op of OPS) {
    for (let i = 0; i < 3000; i++) {
      const q = generate({ level, ops: [op] });
      const filled = q.tokens.map((t) => (t === "?" ? q.answer : t));
      const [left, sym, right, eq, result] = filled;

      assert.equal(eq, "=");
      assert.equal(APPLY[sym](left, right), result, `wrong fact: ${q.key}`);
      for (const n of [left, right, result]) {
        assert.ok(Number.isInteger(n) && n >= 0, `bad number in ${q.key}`);
      }
      assert.equal(q.choices.length, 4, `need 4 choices: ${q.key}`);
      assert.equal(new Set(q.choices).size, 4, `duplicate choice: ${q.key}`);
      assert.ok(q.choices.includes(q.answer), `answer missing: ${q.key}`);
      for (const c of q.choices) {
        assert.ok(Number.isInteger(c) && c >= 0, `bad choice ${c} in ${q.key}`);
      }
      if (level === "easy") assert.ok(!q.tokens.includes("?") || q.tokens[4] === "?");
      count++;
    }
  }
}

// A question never repeats straight after itself when asked to avoid it.
for (let i = 0; i < 500; i++) {
  const first = generate({ level: "easy", ops: ["add"] });
  const next = generate({ level: "easy", ops: ["add"], avoid: first.key });
  assert.notEqual(next.key, first.key);
}

console.log(`questions: ${count} generated questions passed`);
