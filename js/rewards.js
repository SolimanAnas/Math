/*
 * Stars, unlockable characters and the daily challenge for Number Clash.
 * Pure functions, so they can be tested without a browser.
 */
(function (root) {
  "use strict";

  // Characters a family unlocks as their shared star jar fills.
  const UNLOCKS = [
    { id: "cat", stars: 5 },
    { id: "penguin", stars: 12 },
    { id: "koala", stars: 20 },
    { id: "unicorn", stars: 30 },
    { id: "dino", stars: 45 },
    { id: "dragon", stars: 60 },
  ];

  const DAILY = { size: 10, pass: 8, stars: 3, tables: [3, 4, 5, 6, 7, 8, 9] };

  function fresh() {
    return { stars: 0, done: "", streak: 0 };
  }

  function sanitize(raw) {
    const s = fresh();
    if (!raw || typeof raw !== "object") return s;
    if (Number.isInteger(raw.stars) && raw.stars > 0) s.stars = raw.stars;
    if (typeof raw.done === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.done)) s.done = raw.done;
    if (Number.isInteger(raw.streak) && raw.streak > 0) s.streak = raw.streak;
    return s;
  }

  const pad = (n) => String(n).padStart(2, "0");

  // The local calendar day, so the challenge changes at the family's midnight.
  function dayKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function prevDay(key) {
    const [y, m, d] = key.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d - 1));
  }

  // Small seeded generator, so every phone gets the same challenge on a day.
  function seeded(key) {
    let h = 2166136261;
    for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }

  function dailyTable(key) {
    const rand = seeded(key);
    return DAILY.tables[Math.floor(rand() * DAILY.tables.length)];
  }

  // Ten different facts from the day's table, in a mixed order.
  function dailyRound(key) {
    const table = dailyTable(key);
    const rand = seeded(key + "/round");
    const others = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    return others.slice(0, DAILY.size).map((n) => (rand() < 0.5 ? [table, n] : [n, table]));
  }

  const isOpen = (id, stars) => {
    const u = UNLOCKS.find((x) => x.id === id);
    return !u || stars >= u.stars;
  };

  const nextUnlock = (stars) => UNLOCKS.find((u) => u.stars > stars) || null;

  // Stars for a finished match. A player who got nothing right earns nothing,
  // so leaving the phone on the table doesn't fill the jar.
  function matchStars(r) {
    if (r.mode === "practice") {
      const total = r.right + r.wrong;
      if (!r.right) return 0;
      return 1 + (r.right / total >= 0.8 ? 1 : 0) + (r.wrong === 0 ? 1 : 0);
    }
    if (r.mode === "solo") return r.right ? 1 + (r.won ? 2 : 0) : 0;
    return r.players.filter((p) => p.right > 0).length;
  }

  // Adds stars and reports which characters the new total unlocked.
  function award(state, n) {
    const before = state.stars;
    state.stars = before + Math.max(0, n);
    const unlocked = UNLOCKS.filter((u) => u.stars > before && u.stars <= state.stars).map(
      (u) => u.id,
    );
    return unlocked;
  }

  // Records a daily challenge try. Passing once a day earns the bonus and
  // keeps the streak going; a failed try can be played again.
  function finishDaily(state, key, right) {
    if (state.done === key)
      return { stars: 0, passed: right >= DAILY.pass, already: true, unlocked: [] };
    if (right < DAILY.pass) return { stars: 0, passed: false, already: false, unlocked: [] };
    state.streak = state.done === prevDay(key) ? state.streak + 1 : 1;
    state.done = key;
    const unlocked = award(state, DAILY.stars);
    return { stars: DAILY.stars, passed: true, already: false, unlocked };
  }

  // The streak only counts while yesterday or today was done.
  const streakNow = (state, key) =>
    state.done === key || state.done === prevDay(key) ? state.streak : 0;

  const api = {
    UNLOCKS,
    DAILY,
    fresh,
    sanitize,
    dayKey,
    prevDay,
    dailyTable,
    dailyRound,
    isOpen,
    nextUnlock,
    matchStars,
    award,
    finishDaily,
    streakNow,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NumberClashRewards = api;
})(typeof window !== "undefined" ? window : globalThis);
