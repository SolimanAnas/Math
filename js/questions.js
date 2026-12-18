/*
 * Question generator for Number Clash.
 * Works in the browser (window.NumberClashQuestions) and in Node (module.exports).
 */
(function (root) {
  "use strict";

  const SYMBOL = { add: "+", sub: "−", mul: "×", div: "÷" };

  // How often a level asks for the missing number (e.g. 7 + ? = 12).
  const MISSING_RATE = { easy: 0, medium: 0.15, hard: 0.3, expert: 0.4 };

  function rand(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // Two numbers that add up to at most `max`, each at least `min`.
  function sumPair(level) {
    switch (level) {
      case "easy": {
        const a = rand(1, 9);
        return [a, rand(1, 10 - a)];
      }
      case "medium": {
        const a = rand(3, 40);
        return [a, rand(2, 50 - a)];
      }
      case "hard": {
        const a = rand(12, 150);
        return [a, rand(8, 200 - a)];
      }
      default: {
        const a = rand(100, 800);
        return [a, rand(25, 999 - a)];
      }
    }
  }

  function productPair(level) {
    switch (level) {
      case "easy":
        return [rand(1, 5), rand(1, 5)];
      case "medium":
        return [rand(2, 10), rand(2, 10)];
      case "hard":
        return Math.random() < 0.6 ? [rand(2, 12), rand(2, 12)] : [rand(11, 30), rand(2, 9)];
      default:
        return Math.random() < 0.5 ? [rand(11, 25), rand(11, 19)] : [rand(101, 250), rand(2, 9)];
    }
  }

  function divisionPair(level) {
    // Returns [quotient, divisor]; dividend = quotient * divisor.
    switch (level) {
      case "easy":
        return [rand(1, 5), rand(1, 5)];
      case "medium":
        return [rand(1, 10), rand(2, 10)];
      case "hard":
        return [rand(2, 12), rand(2, 12)];
      default:
        return [rand(5, 25), rand(3, 20)];
    }
  }

  // Builds the plain fact: left op right = result.
  function fact(op, level) {
    if (op === "add") {
      const [a, b] = sumPair(level);
      return { left: a, right: b, result: a + b };
    }
    if (op === "sub") {
      const [a, b] = sumPair(level);
      return { left: a + b, right: b, result: a };
    }
    if (op === "mul") {
      const [a, b] = productPair(level);
      return Math.random() < 0.5
        ? { left: a, right: b, result: a * b }
        : { left: b, right: a, result: a * b };
    }
    const [q, d] = divisionPair(level);
    return { left: q * d, right: d, result: q };
  }

  function distractors(answer, op, f) {
    const near = new Set();
    const add = (v) => {
      if (Number.isInteger(v) && v >= 0 && v !== answer) near.add(v);
    };
    add(answer + 1);
    add(answer - 1);
    add(answer + 2);
    add(answer - 2);
    if (answer >= 10) {
      add(answer + 10);
      add(answer - 10);
    }
    if (op === "mul") {
      add(answer + f.left);
      add(answer - f.left);
      add(answer + f.right);
      add(answer - f.right);
    }
    const digits = String(answer);
    if (digits.length >= 2) {
      add(Number(digits.slice(0, -2) + digits.slice(-1) + digits.slice(-2, -1)));
    }
    const picked = shuffle([...near]).slice(0, 3);
    let spread = 3;
    while (picked.length < 3) {
      const v = answer + (Math.random() < 0.5 ? -1 : 1) * rand(1, spread++);
      if (v >= 0 && v !== answer && !picked.includes(v)) picked.push(v);
    }
    return picked;
  }

  /**
   * generate({ level, ops, avoid }) -> {
   *   tokens: e.g. [7, "+", 5, "=", "?"] or [7, "+", "?", "=", 12],
   *   answer, choices (4 shuffled numbers), op, key
   * }
   */
  function generate(options) {
    const level = (options && options.level) || "easy";
    const ops = options && options.ops && options.ops.length ? options.ops : ["add"];
    const avoid = options && options.avoid;

    for (let tries = 0; tries < 20; tries++) {
      const op = pick(ops);
      const f = fact(op, level);
      const sym = SYMBOL[op];
      let tokens;
      let answer;

      if (Math.random() < MISSING_RATE[level]) {
        if (Math.random() < 0.5) {
          tokens = [f.left, sym, "?", "=", f.result];
          answer = f.right;
        } else {
          tokens = ["?", sym, f.right, "=", f.result];
          answer = f.left;
        }
      } else {
        tokens = [f.left, sym, f.right, "=", "?"];
        answer = f.result;
      }

      const key = tokens.join(" ");
      if (key === avoid) continue;

      const choices = shuffle([answer, ...distractors(answer, op, f)]);
      return { tokens, answer, choices, op, key };
    }
    return generate({ level, ops });
  }

  // A question for one given fact, e.g. ("mul", 7, 8) -> 7 × 8 = ?
  function fromFact(op, left, right) {
    const result = op === "mul" ? left * right : op === "add" ? left + right : null;
    if (result === null) throw new Error("fromFact supports add and mul");
    const f = { left, right, result };
    const tokens = [left, SYMBOL[op], right, "=", "?"];
    const choices = shuffle([result, ...distractors(result, op, f)]);
    return { tokens, answer: result, choices, op, key: tokens.join(" ") };
  }

  const api = { generate, fromFact, SYMBOL };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.NumberClashQuestions = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
