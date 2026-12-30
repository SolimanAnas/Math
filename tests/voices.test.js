"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { strings } = require("../js/i18n.js");

// Execute the real read-aloud block against a fake browser speech engine.
const source = fs.readFileSync(path.join(__dirname, "../js/game.js"), "utf8");
const block = source.match(
  /\/\/ ---------- read aloud ----------([\s\S]*?)\/\/ ---------- robot ----------/,
);
assert.ok(block, "read-aloud block found in game.js");

const voice = (name, lang, localService) => ({ name, lang, localService, voiceURI: name });
const localPlain = voice("Android Speech", "en-US", true);
const onlineNatural = voice("Google US English Natural", "en-GB", false);
const localRobotic = voice("eSpeak English", "en-US", true);
const novelty = voice("Zarvox", "en-US", true);
const arabic = voice("Arabic", "ar-SA", true);
const unknown = voice("Unknown provider", "en-US", undefined);
const all = [onlineNatural, localRobotic, novelty, localPlain, arabic, unknown];

function harness(voices, supported = true) {
  const utterances = [];
  const events = {};
  const note = { hidden: true, textContent: "" };
  const settings = { voice: true, lang: "en" };
  let throwNext = false;
  const synth = {
    getVoices: () => voices,
    addEventListener: (type, fn) => (events[type] = fn),
    cancel() {},
    speak(u) {
      utterances.push(u);
      if (throwNext) {
        throwNext = false;
        throw Error("Speech engine unavailable");
      }
    },
  };
  function Utterance(text) {
    this.text = text;
  }
  const window = supported ? { speechSynthesis: synth, SpeechSynthesisUtterance: Utterance } : {};
  const api = vm.runInNewContext(
    `(function () {${block[1]}\nreturn { rankVoices, speak, hush, voiceNotice, resetVoices };})()`,
    {
      window,
      SpeechSynthesisUtterance: Utterance,
      settings,
      $: () => note,
      t: (key) => strings[settings.lang][key],
    },
  );
  return {
    ...api,
    settings,
    utterances,
    note,
    events,
    setVoices: (next) => (voices = next),
    failNext: () => (throwNext = true),
  };
}

const h = harness(all);
const names = (list) => Array.from(list, (v) => v.name);
assert.deepEqual(names(h.rankVoices(all, "en")), ["Android Speech", "eSpeak English", "Zarvox"]);
assert.deepEqual(names(h.rankVoices(all, "ar")), ["Arabic"]);
assert.deepEqual(names(h.rankVoices([onlineNatural, unknown], "en")), []);
h.speak("7 plus 5 equals what?");
assert.equal(h.utterances[0].voice, localPlain);
h.utterances[0].onerror({ error: "network" });
assert.equal(h.utterances[1].voice, localRobotic);
h.utterances[1].onerror({ error: "synthesis-failed" });
assert.equal(h.utterances.length, 2, "retry at most once per question");
assert.equal(h.note.hidden, false);
h.speak("next");
assert.equal(h.utterances[2].voice, novelty);
h.utterances[2].onstart();
assert.equal(h.note.hidden, true);
h.hush();
h.utterances[2].onerror({ error: "synthesis-failed" });
assert.equal(h.utterances.length, 3, "cancelled questions cannot retry later");
h.settings.voice = false;
h.speak("disabled");
assert.equal(h.utterances.length, 3);

const unavailable = harness([]);
unavailable.voiceNotice();
assert.equal(unavailable.note.hidden, false, "empty voice lists must not fail silently");
unavailable.speak("no voice");
assert.equal(unavailable.utterances.length, 0);
unavailable.setVoices([onlineNatural, unknown]);
unavailable.events.voiceschanged();
unavailable.speak("still no local voice");
assert.equal(unavailable.utterances.length, 0, "no default or cloud fallback");
unavailable.settings.lang = "ar";
unavailable.voiceNotice();
assert.equal(unavailable.note.textContent, strings.ar.noVoice);
unavailable.setVoices([arabic]);
unavailable.events.voiceschanged();
assert.equal(unavailable.note.hidden, true);
unavailable.speak("٧ زائد ٥");
assert.equal(unavailable.utterances[0].voice, arabic);

const unsupported = harness([], false);
unsupported.settings.voice = false;
unsupported.voiceNotice();
assert.equal(unsupported.note.textContent, strings.en.voiceUnsupported);
assert.equal(unsupported.note.hidden, false);
unsupported.speak("unsupported");
assert.equal(unsupported.utterances.length, 0);

const thrown = harness([localPlain, localRobotic]);
thrown.failNext();
thrown.speak("retry");
assert.deepEqual(
  thrown.utterances.map((u) => u.voice),
  [localPlain, localRobotic],
);

console.log(
  "voices: local-only selection, missing/late voices, failure retry, cancellation, and unsupported browsers passed",
);
