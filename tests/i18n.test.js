"use strict";

const assert = require("node:assert/strict");
const { strings, pluralForm, pluralKey } = require("../js/i18n.js");

// Arabic: 1, 2, 3-10 and 11+ differ, and the pattern repeats every 100.
const forms = { 0: "many", 1: "one", 2: "two", 3: "few", 10: "few", 11: "many", 99: "many" };
for (const [n, form] of Object.entries(forms)) assert.equal(pluralForm("ar", Number(n)), form, n);
for (const n of [103, 110, 203]) assert.equal(pluralForm("ar", n), "few", String(n));
for (const n of [111, 199, 100, 101]) assert.equal(pluralForm("ar", n), "many", String(n));
assert.equal(pluralForm("en", 1), "one");
assert.equal(pluralForm("en", 2), "other");

assert.equal(
  strings.en[pluralKey(strings, "en", "nextFriend", 1)],
  "{n} more star to unlock {who}",
);
assert.equal(
  strings.en[pluralKey(strings, "en", "nextFriend", 5)],
  "{n} more stars to unlock {who}",
);
assert.equal(pluralKey(strings, "ar", "streak", 2), "streak_two");
assert.equal(pluralKey(strings, "ar", "streak", 5), "streak_few");
assert.equal(pluralKey(strings, "ar", "streak", 12), "streak");
assert.equal(pluralKey(strings, "ar", "jarLabel", 1), "jarLabel_one");
assert.equal(pluralKey(strings, "ar", "nextFriend", 2), "nextFriend_two");
assert.ok(strings.en.dailyAnswer && strings.ar.dailyAnswer);

console.log("i18n: plural forms passed");
