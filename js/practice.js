/*
 * Times-table practice for Number Clash.
 * Builds a round of facts that leans towards the ones a child found hard before,
 * and remembers how each fact went. Works in the browser (window.NumberClashPractice)
 * and in Node (module.exports).
 */
(function (root) {
  "use strict";

  const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const ROUND = 20;
  const SLOW_MS = 6000;

  const factKey = (a, b) => `${a}x${b}`;

  // Only an object can persist named fact keys through JSON serialization.
  function parseStats(value) {
    try {
      const raw = JSON.parse(value || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch {
      return {};
    }
  }

  // Stored stats can be damaged: a bad entry or field counts as zero.
  const count = (s, k) => (s && typeof s === "object" && Number.isFinite(s[k]) ? s[k] : 0);

  // All facts for one table (e.g. 7 × 1 … 7 × 10), or tables 2 to 10 mixed.
  function allFacts(table) {
    const tables = table === "mix" ? TABLES.slice(0, 9) : [table];
    const out = [];
    tables.forEach((t) => {
      for (let n = 1; n <= (t > 10 ? 12 : 10); n++) out.push([t, n]);
    });
    return out;
  }

  // How much a fact needs practice: unseen facts count a little, misses and slow
  // answers count a lot, and each right answer pays some of that back.
  function weight(stats, a, b) {
    const s = stats[factKey(...orderForKey(a, b))];
    if (s === undefined) return 2;
    return Math.max(
      0.5,
      1 + count(s, "wrong") * 3 + count(s, "slow") * 1.5 - count(s, "right") * 0.5,
    );
  }

  function pickWeighted(items, weights, rand) {
    const total = weights.reduce((x, y) => x + y, 0);
    let r = rand() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return items.length - 1;
  }

  // A round of `size` facts with no fact twice in a row. The order of each pair is
  // mixed (7 × 8 and 8 × 7) so the child learns both.
  function makeRound(table, stats, size, rand) {
    const random = rand || Math.random;
    const facts = allFacts(table);
    const round = [];
    let pool = [];
    while (round.length < (size || ROUND)) {
      if (!pool.length) pool = facts.slice();
      const weights = pool.map(([a, b]) => weight(stats || {}, a, b));
      const k = pickWeighted(pool, weights, random);
      const [a, b] = pool.splice(k, 1)[0];
      round.push(random() < 0.5 ? [a, b] : [b, a]);
    }
    return round;
  }

  // Updates the stats after an answer and says whether to ask the fact again soon.
  function record(stats, a, b, right, ms) {
    const key = factKey(...orderForKey(a, b));
    const old = stats[key];
    const s = (stats[key] = {
      ...(old && typeof old === "object" ? old : null),
      right: count(old, "right"),
      wrong: count(old, "wrong"),
      slow: count(old, "slow"),
    });
    const slow = right && ms > SLOW_MS;
    if (right) s.right++;
    else s.wrong++;
    if (slow) s.slow++;
    return !right || slow;
  }

  // 7 × 8 and 8 × 7 share one record, kept under the smaller number first.
  function orderForKey(a, b) {
    return a <= b ? [a, b] : [b, a];
  }

  // The facts that most need work, hardest first, e.g. [[7, 8], [6, 9]].
  function toWork(stats, limit) {
    const need = (s) => count(s, "wrong") * 3 + count(s, "slow");
    return Object.entries(stats || {})
      .filter(([, s]) => count(s, "wrong") + count(s, "slow") > count(s, "right"))
      .sort((x, y) => need(y[1]) - need(x[1]))
      .slice(0, limit || 4)
      .map(([k]) => k.split("x").map(Number));
  }

  const api = {
    TABLES,
    ROUND,
    SLOW_MS,
    parseStats,
    allFacts,
    makeRound,
    weight,
    record,
    toWork,
    factKey,
    orderForKey,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.NumberClashPractice = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
