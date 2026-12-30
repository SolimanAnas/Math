"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "../css/style.css"), "utf8");
const rule = (selector) => {
  const start = css.indexOf(selector + " {");
  assert.ok(start >= 0, selector);
  return css.slice(start, css.indexOf("}", start));
};
const rotated = rule("#game:not(.solo) .half.p0");
assert.match(rotated, /padding-left:\s*calc\(34px \+ env\(safe-area-inset-right\)\)/);
assert.match(rotated, /padding-right:\s*calc\(34px \+ env\(safe-area-inset-left\)\)/);
assert.match(rule(".half.p0"), /transform:\s*rotate\(180deg\)/);
assert.match(rule("#game.solo .half.p0"), /transform:\s*none/);
const practice = rule("#game.practice .half.p1");
assert.match(practice, /padding-left:\s*max\(14px, env\(safe-area-inset-left\)\)/);
assert.match(practice, /padding-right:\s*max\(14px, env\(safe-area-inset-right\)\)/);
assert.match(rule(".rail"), /top:\s*calc\(8px \+ env\(safe-area-inset-top\)\)/);
assert.match(rule(".rail"), /bottom:\s*calc\(8px \+ env\(safe-area-inset-bottom\)\)/);

console.log("safe area: rotated sides, normal solo/practice sides, and rail margins passed");
