"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// The ranking code lives in game.js (it runs in the browser); pull it out between its markers.
const source = fs.readFileSync(path.join(__dirname, "../js/game.js"), "utf8");
const block = source.match(/\/\/ <voice-ranking>([\s\S]*?)\/\/ <\/voice-ranking>/);
assert.ok(block, "voice-ranking block found in game.js");
const { voiceScore, rankVoices } = vm.runInNewContext(
  `(function () {${block[1]}\nreturn { voiceScore, rankVoices };})()`,
);

const voice = (name, lang, localService) => ({ name, lang, localService, voiceURI: name });
const names = (list) => list.map((v) => v.name);

const localPlain = voice("Android Speech", "en-US", true);
const onlinePlain = voice("Online Voice", "en-US", false);
const onlineNatural = voice("Google US English Natural", "en-GB", false);
const localRobotic = voice("eSpeak English", "en-US", true);
const novelty = voice("Zarvox", "en-US", true);
const arabic = voice("Arabic", "ar-SA", true);
const all = [onlineNatural, localRobotic, onlinePlain, novelty, localPlain, arabic];

// On-device voices come first, even over a natural online voice.
assert.deepEqual(names(rankVoices(all, "en")), [
  "Android Speech",
  "Google US English Natural",
  "Online Voice",
  "eSpeak English",
  "Zarvox",
]);
assert.ok(voiceScore(localPlain, "en") > voiceScore(onlineNatural, "en"));
// A robotic or novelty voice stays below a natural online voice.
assert.ok(voiceScore(localRobotic, "en") < voiceScore(onlineNatural, "en"));
assert.ok(voiceScore(novelty, "en") < voiceScore(onlinePlain, "en"));
// Other languages are left out.
assert.deepEqual(names(rankVoices(all, "ar")), ["Arabic"]);
assert.equal(voiceScore(arabic, "en"), -Infinity);
// Offline, online voices are skipped.
assert.deepEqual(names(rankVoices(all, "en", { online: false })), [
  "Android Speech",
  "eSpeak English",
  "Zarvox",
]);
// A voice that failed is skipped until the set is cleared.
const failed = new Set(["Android Speech"]);
assert.equal(rankVoices(all, "en", { failed })[0].name, "Google US English Natural");
failed.clear();
assert.equal(rankVoices(all, "en", { failed })[0].name, "Android Speech");
assert.deepEqual(rankVoices([], "en"), []);

console.log("voices: on-device first, robotic last, offline and failed voices skipped");
