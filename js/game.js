/*
 * Number Clash: two-player math duel on one screen.
 */
{
  const Q = window.NumberClashQuestions;
  const STR = window.NumberClashStrings;
  const AV = window.NumberClashAvatars;
  const PR = window.NumberClashPractice;
  const RW = window.NumberClashRewards;
  const PL = window.NumberClashPlural;

  const STORE_KEY = "numberClash.settings.v1";
  const PRACTICE_KEY = "numberClash.practice.v1";
  const REWARDS_KEY = "numberClash.rewards.v1";
  // The day of the daily challenge being played, or null for a normal match.
  let dailyKey = null;
  const PRACTICE_RIGHT_MS = 650;
  const PRACTICE_WRONG_MS = 2000;
  const LEVELS = ["easy", "medium", "hard", "expert"];
  const AGES = [{ a: 5, b: 6 }, { a: 7, b: 8 }, { a: 9, b: 10 }, { a: 11 }];
  const OPS = ["add", "sub", "mul", "div"];
  const HEAD_SECS = [1, 2, 3];
  const DURATIONS = [60, 90, 120];
  const TARGET = 10; // steps from the middle to a gate
  const FREEZE_MS = 3000;
  const BOOST_MS = 6000;
  const WRONG_PAUSE_MS = 1100;
  const RIGHT_PAUSE_MS = 750;
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  const SKILLS = ["chill", "steady", "speedy"];
  // Robot timing: seconds to answer by level, scaled by the chosen speed.
  const ROBOT_SECS = { easy: 3.4, medium: 4.4, hard: 5.4, expert: 6.4 };
  const ROBOT_PACE = { chill: 1.45, steady: 1, speedy: 0.72 };
  const ROBOT_AIM = { chill: 0.82, steady: 0.88, speedy: 0.94 };

  const $ = (s) => document.querySelector(s);

  const defaults = () => ({
    lang: "en",
    digits: "western",
    sound: true,
    voice: false,
    // A head start for one player: the other one waits `secs` before answering.
    head: { player: -1, secs: 2 },
    duration: 90,
    powers: true,
    seenHelp: false,
    mode: "duo",
    robot: "steady",
    table: "mix",
    level: "easy",
    ops: ["add", "sub"],
    players: [
      { name: "", avatar: "fox" },
      { name: "", avatar: "panda" },
    ],
  });

  let settings = defaults();

  // ---------- settings ----------

  function sanitize(raw) {
    const s = defaults();
    if (!raw || typeof raw !== "object") return s;
    if (raw.lang === "ar" || raw.lang === "en") s.lang = raw.lang;
    if (raw.digits === "arabic" || raw.digits === "western") s.digits = raw.digits;
    if (typeof raw.sound === "boolean") s.sound = raw.sound;
    if (typeof raw.voice === "boolean") s.voice = raw.voice;
    if (raw.head && typeof raw.head === "object") {
      if ([-1, 0, 1].includes(raw.head.player)) s.head.player = raw.head.player;
      if (HEAD_SECS.includes(raw.head.secs)) s.head.secs = raw.head.secs;
    }
    if (typeof raw.powers === "boolean") s.powers = raw.powers;
    if (typeof raw.seenHelp === "boolean") s.seenHelp = raw.seenHelp;
    if (["duo", "solo", "practice"].includes(raw.mode)) s.mode = raw.mode;
    if (raw.table === "mix" || raw.table === "random" || PR.TABLES.includes(raw.table))
      s.table = raw.table;
    if (SKILLS.includes(raw.robot)) s.robot = raw.robot;
    if (DURATIONS.includes(raw.duration)) s.duration = raw.duration;
    // Older saves kept a level and operations per player; take player 1's.
    const first = Array.isArray(raw.players) && raw.players[0] ? raw.players[0] : {};
    const level = raw.level ?? first.level;
    const ops = raw.ops ?? first.ops;
    if (LEVELS.includes(level)) s.level = level;
    if (Array.isArray(ops)) {
      const valid = OPS.filter((o) => ops.includes(o));
      if (valid.length) s.ops = valid;
    }
    if (Array.isArray(raw.players)) {
      raw.players.slice(0, 2).forEach((p, i) => {
        if (!p || typeof p !== "object") return;
        const d = s.players[i];
        if (typeof p.name === "string") d.name = p.name.slice(0, 12);
        if (AV.list.includes(p.avatar)) d.avatar = p.avatar;
      });
    }
    // Older saves may have both players using the same avatar.
    if (s.players[0].avatar === s.players[1].avatar) {
      s.players[1].avatar = AV.list.find((avatar) => avatar !== s.players[0].avatar);
    }
    return s;
  }

  function readStored() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    } catch {
      return null;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(settings));
    } catch {
      /* storage may be unavailable */
    }
  }

  // ---------- text helpers ----------

  const t = (k) => (STR[settings.lang] && STR[settings.lang][k]) ?? STR.en[k] ?? k;
  const num = (v) => {
    const s = String(v);
    return settings.digits === "arabic"
      ? s.replace(/[0-9]/g, (d) => AR_DIGITS[d]).replace(".", "٫")
      : s;
  };
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => num(o[k]));
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  // A daily challenge plays like practice, whatever mode the menu is on.
  const daily = () => !!dailyKey;
  const solo = () => settings.mode === "solo" && !daily();
  const practice = () => settings.mode === "practice" || daily();
  const playerName = (i) =>
    solo() && i === 0
      ? t("robot")
      : settings.players[i].name.trim() ||
        t(settings.mode !== "duo" || daily() ? "you" : i ? "p2" : "p1");
  // A counted noun in the right form for n (see NumberClashPlural in i18n.js).
  const tn = (k, n) => t(PL.pluralKey(STR, settings.lang, k, n));
  // Which player has a head start in this match (-1 for none). Solo mode has the
  // robot's speed instead.
  const headFor = () => (settings.mode === "duo" && !daily() ? settings.head.player : -1);
  // How long player i waits before answering each question.
  const waitMs = (i) => (headFor() === 1 - i ? settings.head.secs * 1000 : 0);
  const clock = (secs) => {
    const s = Math.max(0, Math.ceil(secs));
    return num(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
  };

  // ---------- sound ----------

  let audio;
  const TUNES = {
    ok: [
      [660, 0.07],
      [880, 0.1],
    ],
    bad: [[170, 0.2]],
    power: [
      [523, 0.07],
      [659, 0.07],
      [784, 0.12],
    ],
    freeze: [
      [1250, 0.05],
      [950, 0.05],
      [650, 0.12],
    ],
    count: [[440, 0.08]],
    go: [[880, 0.22]],
    win: [
      [523, 0.12],
      [659, 0.12],
      [784, 0.12],
      [1046, 0.32],
    ],
  };

  function unlockAudio() {
    if (!settings.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
    } catch {
      audio = null;
    }
  }

  function sfx(kind) {
    if (!settings.sound || !audio) return;
    try {
      let at = audio.currentTime;
      for (const [freq, dur] of TUNES[kind]) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = kind === "bad" ? "square" : "triangle";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(kind === "bad" ? 0.12 : 0.25, at + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        osc.connect(gain).connect(audio.destination);
        osc.start(at);
        osc.stop(at + dur + 0.02);
        at += dur;
      }
    } catch {
      /* ignore audio errors */
    }
  }

  const buzz = (ms) => {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch {
      /* not supported */
    }
  };

  // ---------- menu ----------

  function seg(el, name, options, current) {
    el.innerHTML = options
      .map(
        ([value, label]) =>
          `<button type="button" data-act="${name}" data-v="${value}" aria-pressed="${
            String(value) === String(current)
          }">${esc(label)}</button>`,
      )
      .join("");
  }

  const STAR =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="currentColor"/></svg>';
  const CHEVRON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function robotCard() {
    const skills = SKILLS.map(
      (k) =>
        `<button type="button" data-act="robot" data-v="${k}" aria-pressed="${
          settings.robot === k
        }">${esc(t(k))}</button>`,
    ).join("");
    return `<article class="pcard p0 robotcard">
      <div class="seat"><b>${esc(t("robot"))}</b><small>${esc(t("robotSeat"))}</small></div>
      <div class="pick"><span class="bigav">${AV.svg("robot")}</span></div>
      <div class="skill" role="group" aria-label="${esc(t("robotSkill"))}">${skills}</div>
    </article>`;
  }

  function playerCard(p, i) {
    const you = settings.mode !== "duo";
    return `<article class="pcard p${i}">
      <div class="seat"><b>${esc(t(you ? "you" : i ? "p2" : "p1"))}</b><small>${esc(
        t(practice() ? "practiceSeat" : you ? "youSeat" : i ? "seatBottom" : "seatTop"),
      )}</small></div>
      <div class="pick">
        <button type="button" class="arrow prev" data-act="avatarStep" data-p="${i}" data-v="-1" aria-label="${esc(
          t("prevAv"),
        )}">${CHEVRON}</button>
        <button type="button" class="bigav" data-act="avatarStep" data-p="${i}" data-v="1" aria-label="${esc(
          t("av_" + p.avatar) + ", " + t("nextAv"),
        )}">${AV.svg(p.avatar)}</button>
        <button type="button" class="arrow next" data-act="avatarStep" data-p="${i}" data-v="1" aria-label="${esc(
          t("nextAv"),
        )}">${CHEVRON}</button>
      </div>
      <input id="name${i}" class="name" data-p="${i}" maxlength="12" autocomplete="off" enterkeyhint="done"
        aria-label="${esc(t("name"))}" value="${esc(p.name)}" placeholder="${esc(
          t(you ? "you" : i ? "p2" : "p1"),
        )}">
    </article>`;
  }

  // The head-start rows name the players, so they follow name edits.
  function renderHeadPrefs() {
    seg(
      $("#segHead"),
      "headPlayer",
      [
        [-1, t("off")],
        [0, playerName(0)],
        [1, playerName(1)],
      ],
      settings.head.player,
    );
    seg(
      $("#segHeadSecs"),
      "headSecs",
      HEAD_SECS.map((n) => [n, `${num(n)} ${t("secShort")}`]),
      settings.head.secs,
    );
    $("#headPref").hidden = settings.mode !== "duo";
    $("#headSecsPref").hidden = settings.mode !== "duo" || settings.head.player < 0;
  }

  function summaryHTML() {
    return `<button type="button" class="summary" data-act="openSettings">
        ${
          practice()
            ? ""
            : `<span>${esc(t("time"))}: <b>${clock(settings.duration)}</b></span>
        <span>${esc(t(settings.powers ? "powersOn" : "powersOff"))}</span>`
        }
        ${voiceOn() ? `<span>${esc(t("voiceOn"))}</span>` : ""}
        ${
          headFor() >= 0
            ? `<span>${esc(t("headStart"))}: <b>${esc(playerName(headFor()))} +${num(
                settings.head.secs,
              )} ${esc(t("secShort"))}</b></span>`
            : ""
        }
        <span class="chg">${esc(t("change"))}</span>
      </button>`;
  }

  function practiceCard() {
    const tables = ["mix", "random", ...PR.TABLES]
      .map(
        (n) =>
          `<button type="button" class="chip tbl${typeof n === "string" ? " wide" : ""}" data-act="table" data-v="${n}" aria-pressed="${
            settings.table === n
          }">${
            n === "random"
              ? `${DICE}<b>${esc(t("random"))}</b>`
              : n === "mix"
                ? `<b>${esc(t("mix"))}</b>`
                : `<span class="sym">×${num(n)}</span>`
          }</button>`,
      )
      .join("");
    const hint =
      settings.table === "mix"
        ? "mixHint"
        : settings.table === "random"
          ? "randomHint"
          : "practiceHint";
    return `<div class="lbl" id="tableLabel">${esc(t("table"))}</div>
      <div class="tables" role="group" aria-labelledby="tableLabel">${tables}</div>
      <p class="hint">${esc(fill(t(hint), { n: PR.ROUND, a: 2, b: 10 }))}</p>
      ${summaryHTML()}`;
  }

  function setupCard() {
    if (practice()) return practiceCard();
    const levels = LEVELS.map(
      (l, k) =>
        `<button type="button" class="chip lvl" data-act="level" data-v="${l}" aria-pressed="${
          settings.level === l
        }"><span class="stars">${STAR.repeat(k + 1)}</span><b>${esc(t(l))}</b><small>${esc(
          fill(t(AGES[k].b ? "ages" : "agesUp"), AGES[k]),
        )}</small></button>`,
    ).join("");
    const ops = OPS.map(
      (o) =>
        `<button type="button" class="chip op" data-act="op" data-v="${o}" aria-pressed="${settings.ops.includes(
          o,
        )}"><span class="sym">${Q.SYMBOL[o]}</span><small>${esc(t(o))}</small></button>`,
    ).join("");
    return `<div class="lbl" id="levelLabel">${esc(t("level"))}</div>
      <div class="levels" role="group" aria-labelledby="levelLabel">${levels}</div>
      <div class="lbl" id="opsLabel">${esc(t("ops"))}</div>
      <div class="ops" role="group" aria-labelledby="opsLabel">${ops}</div>
      <p class="notice" id="opsNotice" role="status"></p>
      ${summaryHTML()}`;
  }

  function applyLang() {
    const root = document.documentElement;
    root.lang = settings.lang;
    root.dir = settings.lang === "ar" ? "rtl" : "ltr";
    document.title = t("title");
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
    $("#pauseBtn").setAttribute("aria-label", t("pause"));
    $("#helpBtn").setAttribute("aria-label", t("help"));
    $("#settingsBtn").setAttribute("aria-label", t("settings"));
    $("#rematchBtn").setAttribute("aria-label", t("rematch"));
    $("#endMenuBtn").setAttribute("aria-label", t("menu"));
    const lb = $("#langBtn");
    lb.textContent = t("langShort");
    lb.lang = settings.lang === "ar" ? "en" : "ar";
  }

  function renderMenu() {
    applyLang();
    renderJar();
    seg(
      $("#segLang"),
      "lang",
      [
        ["en", "English"],
        ["ar", "العربية"],
      ],
      settings.lang,
    );
    seg(
      $("#segDigits"),
      "digits",
      [
        ["western", "123"],
        ["arabic", "١٢٣"],
      ],
      settings.digits,
    );
    seg(
      $("#segTime"),
      "duration",
      DURATIONS.map((d) => [d, clock(d)]),
      settings.duration,
    );
    seg(
      $("#segPowers"),
      "powers",
      [
        ["true", t("on")],
        ["false", t("off")],
      ],
      settings.powers,
    );
    seg(
      $("#segSound"),
      "sound",
      [
        ["true", t("on")],
        ["false", t("off")],
      ],
      settings.sound,
    );
    seg(
      $("#segVoice"),
      "voice",
      [
        ["true", t("on")],
        ["false", t("off")],
      ],
      settings.voice,
    );
    $("#voicePref").hidden = !synth;
    renderHeadPrefs();
    voiceNotice();
    $("#setup").innerHTML = setupCard();
    seg(
      $("#segMode"),
      "mode",
      [
        ["duo", t("modeDuo")],
        ["solo", t("modeSolo")],
        ["practice", t("modePractice")],
      ],
      settings.mode,
    );
    $("#segMode").setAttribute("aria-label", t("mode"));
    $("#players").classList.toggle("single", practice());
    $("#players").innerHTML = practice()
      ? playerCard(settings.players[1], 1)
      : (solo() ? robotCard() : playerCard(settings.players[0], 0)) +
        `<span class="vs" aria-hidden="true">${esc(t("vs"))}</span>` +
        playerCard(settings.players[1], 1);
  }

  // ---------- stars, characters and the daily challenge ----------

  const DICE =
    '<svg class="dice" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4.5" fill="#fff" stroke="currentColor" stroke-width="2"/><circle cx="8.2" cy="8.2" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="15.8" cy="15.8" r="1.7" fill="currentColor"/></svg>';
  const STAR_ICON =
    '<svg class="staricon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" fill="#ffd23f" stroke="#1f2430" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const LOCK_ICON =
    '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#1f2430"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#1f2430" stroke-width="2.4"/></svg>';

  function loadRewards() {
    try {
      return RW.sanitize(JSON.parse(localStorage.getItem(REWARDS_KEY) || "{}"));
    } catch (e) {
      return RW.fresh();
    }
  }

  function saveRewards(state) {
    try {
      localStorage.setItem(REWARDS_KEY, JSON.stringify(state));
    } catch (e) {
      /* storage full or blocked: stars from this match are lost */
    }
  }

  const today = () => RW.dayKey(new Date());

  function renderJar() {
    const r = loadRewards();
    const key = today();
    const done = r.done === key;
    $("#jarBtn").innerHTML = `<span class="count">${STAR_ICON}<b>${num(r.stars)}</b></span>
      <span class="daily${done ? " done" : ""}">${esc(
        done ? t("dailyDoneShort") : fill(t("dailyShort"), { n: RW.dailyTable(key) }),
      )}</span>`;
    $("#jarBtn").setAttribute("aria-label", fill(tn("jarLabel", r.stars), { n: r.stars }));
    if (openSheet && openSheet.id === "rewardsLayer") renderRewards();
  }

  function renderRewards() {
    const r = loadRewards();
    const key = today();
    const done = r.done === key;
    const streak = RW.streakNow(r, key);
    const next = RW.nextUnlock(r.stars);
    const prev = [...RW.UNLOCKS].reverse().find((u) => u.stars <= r.stars);
    const from = prev ? prev.stars : 0;
    const pct = next ? Math.round(((r.stars - from) / (next.stars - from)) * 100) : 100;
    const friends = AV.list
      .map((id) => {
        const open = RW.isOpen(id, r.stars);
        const need = (RW.UNLOCKS.find((u) => u.id === id) || {}).stars;
        return `<li class="${open ? "open" : "locked"}">${AV.svg(id)}<span>${
          open ? esc(t("av_" + id)) : `${LOCK_ICON}${num(need)}`
        }</span></li>`;
      })
      .join("");
    $("#rewardsBody").innerHTML = `<div class="jarbig">${STAR_ICON}<b>${num(r.stars)}</b></div>
      <div class="nextup">
        <div class="bar"><i style="width:${pct}%"></i></div>
        <p>${esc(next ? fill(tn("nextFriend", next.stars - r.stars).replace("{who}", t("av_" + next.id)), { n: next.stars - r.stars }) : t("allFriends"))}</p>
      </div>
      <section class="dailycard${done ? " done" : ""}">
        <h3>${esc(t("dailyTitle"))}</h3>
        <p>${esc(
          done
            ? t("dailyDone")
            : fill(t("dailyHint"), {
                t: RW.dailyTable(key),
                n: RW.DAILY.size,
                k: RW.DAILY.pass,
                s: RW.DAILY.stars,
              }),
        )}</p>
        ${streak ? `<p class="streak">${esc(fill(streak === 1 ? t("streakOne") : tn("streak", streak), { n: streak }))}</p>` : ""}
        ${done ? "" : `<button type="button" class="big go" data-act="daily">${esc(t("dailyGo"))}</button>`}
      </section>
      <h3 class="lbl">${esc(t("friends"))}</h3>
      <ul class="friends">${friends}</ul>
      <p class="hint">${esc(fill(t("howStars"), { a: 1, b: 2, c: 3 }))}</p>`;
  }

  // Works out the stars for a finished match, saves them, and returns what to show.
  function awardMatch(winner) {
    const r = loadRewards();
    let stars = 0;
    let note = "";
    if (dailyKey) {
      const res = RW.finishDaily(r, dailyKey, G.p[1].correct);
      stars = res.stars;
      note = res.already ? "dailyAlready" : res.passed ? "dailyWon" : "dailyMissed";
      saveRewards(r);
      return { stars, per: [0, stars], unlocked: res.unlocked, note };
    }
    let per = [0, 0];
    if (practice()) {
      stars = RW.matchStars({ mode: "practice", right: G.p[1].correct, wrong: G.p[1].wrong });
      per = [0, stars];
    } else if (solo()) {
      stars = RW.matchStars({ mode: "solo", right: G.p[1].correct, won: winner === 1 });
      per = [0, stars];
    } else {
      per = G.p.map((p) => (p.correct > 0 ? 1 : 0));
      stars = per[0] + per[1];
    }
    const unlocked = RW.award(r, stars);
    saveRewards(r);
    return { stars, per, unlocked, note };
  }

  function rewardHTML(gain, i) {
    const n = gain.per[i];
    let html = "";
    if (gain.note)
      html += `<p class="dnote">${esc(fill(t(gain.note), { k: RW.DAILY.pass, n: RW.DAILY.size }))}</p>`;
    if (n) html += `<p class="earned">${STAR_ICON}<b>+${num(n)}</b></p>`;
    gain.unlocked.forEach((id) => {
      html += `<p class="unlock"><span class="mini">${AV.svg(id)}</span>${esc(
        t("newFriend").replace("{who}", t("av_" + id)),
      )}</p>`;
    });
    return html;
  }

  function startDaily() {
    dailyKey = today();
    hideSheet(true);
    showGame();
  }

  // ---------- sheets and the Android back button ----------

  let openSheet = null;
  let sheetOpener = null;
  let privacyParent = null; // the sheet the policy returns to

  function pushHistory(tag) {
    try {
      history.pushState({ nc: tag }, "");
    } catch {
      /* history may be locked inside a frame */
    }
  }

  function popHistory() {
    try {
      if (history.state && history.state.nc) history.back();
    } catch {
      /* ignore */
    }
  }

  function showSheet(id) {
    if (openSheet) return;
    sheetOpener = document.activeElement;
    openSheet = $(id);
    openSheet.hidden = false;
    $("#menu").inert = true;
    pushHistory("sheet");
    const first = openSheet.querySelector("[aria-pressed='true'], .big");
    if (first) first.focus({ preventScroll: true });
  }

  // The policy opens in place of the settings sheet and keeps its single history entry.
  // Closing it brings settings back; if the Back button already used up that entry, push
  // a new one so the next Back closes settings as usual.
  function openPrivacy() {
    const settingsSheet = openSheet;
    if (!settingsSheet || settingsSheet.id !== "settingsLayer") return;
    const policy = t("policy")
      .map(([h, p]) => `<h3>${esc(h)}</h3><p>${esc(p)}</p>`)
      .join("");
    $("#privacyBody").innerHTML = `<p class="date">${esc(t("privacyDate"))}</p>${policy}`;
    settingsSheet.hidden = true;
    openSheet = $("#privacyLayer");
    openSheet.hidden = false;
    privacyParent = settingsSheet;
    $("#privacyBody").scrollTop = 0;
    $("#privacyBody").focus({ preventScroll: true });
  }

  function closePrivacy(fromBack) {
    openSheet.hidden = true;
    openSheet = privacyParent;
    privacyParent = null;
    openSheet.hidden = false;
    if (fromBack) pushHistory("sheet");
    $("#settingsLayer [data-act='privacy']").focus({ preventScroll: true });
  }

  function hideSheet(fromBack) {
    if (!openSheet) return;
    if (openSheet.id === "privacyLayer" && privacyParent) {
      closePrivacy(fromBack);
      return;
    }
    const was = openSheet;
    openSheet.hidden = true;
    openSheet = null;
    $("#menu").inert = false;
    if (was.id === "helpLayer" && !settings.seenHelp) {
      settings.seenHelp = true;
      save();
    }
    if (!fromBack) popHistory();
    const fallback =
      was.id === "helpLayer"
        ? $("#helpBtn")
        : was.id === "rewardsLayer"
          ? $("#jarBtn")
          : $("#settingsBtn");
    const opener = sheetOpener;
    sheetOpener = null;
    const back = opener?.classList.contains("summary")
      ? $("#setup .summary") || fallback
      : opener?.isConnected && $("#menu").contains(opener)
        ? opener
        : fallback;
    back.focus({ preventScroll: true });
  }

  function onAct(e) {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    if (b.dataset.act === "daily") {
      startDaily();
      return;
    }
    const { act, v } = b.dataset;
    const pi = Number(b.dataset.p);
    const p = settings.players[pi];
    switch (act) {
      case "lang":
        settings.lang = v;
        break;
      case "digits":
        settings.digits = v;
        break;
      case "duration":
        settings.duration = Number(v);
        break;
      case "powers":
        settings.powers = v === "true";
        break;
      case "sound":
        settings.sound = v === "true";
        break;
      case "headPlayer":
        settings.head.player = Number(v);
        break;
      case "headSecs":
        settings.head.secs = Number(v);
        break;
      case "voice":
        settings.voice = v === "true";
        // A sample right away shows whether this phone has a voice for the language.
        if (voiceOn()) speak(t("voiceSample"));
        else hush();
        break;
      case "avatarStep": {
        // Step through the characters, skipping the one the other player has.
        const stars = loadRewards().stars;
        const list = AV.list.filter((id) => RW.isOpen(id, stars) || id === p.avatar);
        const taken = settings.mode === "duo" ? settings.players[1 - pi].avatar : null;
        let k = list.indexOf(p.avatar);
        do k = (k + Number(v) + list.length) % list.length;
        while (list[k] === taken);
        p.avatar = list[k];
        break;
      }
      case "mode": {
        settings.mode = v;
        const [a, b] = settings.players;
        if (v === "duo" && a.avatar === b.avatar) {
          // Keep the character the solo player chose and move player 1 to another open one.
          const stars = loadRewards().stars;
          const other = AV.list.find((id) => id !== b.avatar && RW.isOpen(id, stars));
          if (other) a.avatar = other;
        }
        break;
      }
      case "robot":
        settings.robot = v;
        break;
      case "table":
        settings.table = v === "mix" || v === "random" ? v : Number(v);
        break;
      case "level":
        settings.level = v;
        break;
      case "openSettings":
        showSheet("#settingsLayer");
        return;
      case "privacy":
        openPrivacy();
        return;
      case "op":
        if (settings.ops.includes(v)) {
          if (settings.ops.length === 1) {
            $("#opsNotice").textContent = t("opsRequired");
            b.classList.remove("nope");
            void b.offsetWidth;
            b.classList.add("nope");
            return;
          }
          settings.ops = settings.ops.filter((o) => o !== v);
        } else {
          settings.ops = OPS.filter((o) => o === v || settings.ops.includes(o));
        }
        break;
      default:
        return;
    }
    save();
    renderMenu();
    const again = document.querySelector(
      `button[data-act="${act}"][data-v="${v}"]${b.dataset.p ? `[data-p="${b.dataset.p}"]` : ""}${
        b.classList.contains("arrow") ? ".arrow" : ""
      }`,
    );
    if (again) again.focus({ preventScroll: true });
    if (act === "avatarStep") {
      const av = document.querySelector(`.pcard.p${pi} .bigav`);
      av.classList.remove("hop");
      void av.offsetWidth;
      av.classList.add("hop");
    }
  }

  $("#menu").addEventListener("click", onAct);
  $("#settingsLayer").addEventListener("click", onAct);
  $("#langBtn").addEventListener("click", () => {
    settings.lang = settings.lang === "ar" ? "en" : "ar";
    save();
    renderMenu();
  });
  $("#helpBtn").addEventListener("click", () => showSheet("#helpLayer"));
  $("#settingsBtn").addEventListener("click", () => showSheet("#settingsLayer"));
  $("#jarBtn").addEventListener("click", () => {
    renderRewards();
    showSheet("#rewardsLayer");
  });
  $("#rewardsLayer").addEventListener("click", onAct);
  document
    .querySelectorAll("#settingsLayer, #helpLayer, #rewardsLayer, #privacyLayer")
    .forEach((layer) =>
      layer.addEventListener("click", (e) => {
        if (e.target === layer || e.target.closest("[data-close]")) hideSheet(false);
      }),
    );
  document.addEventListener("keydown", (e) => {
    const sheet = openSheet || (!$("#pauseLayer").hidden ? $("#pauseLayer") : null);
    if (!sheet) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (openSheet) hideSheet(false);
      else resume();
    }
    if (e.key !== "Tab") return;
    const buttons = [...sheet.querySelectorAll("button:not(:disabled), [tabindex='0']")];
    if (buttons.length < 1) return;
    const first = buttons[0],
      last = buttons.at(-1);
    const current = document.activeElement;
    if (!sheet.contains(current) || (e.shiftKey ? current === first : current === last)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });

  $("#menu").addEventListener("input", (e) => {
    const el = e.target;
    if (!el.matches("input[data-p]")) return;
    settings.players[Number(el.dataset.p)].name = el.value.slice(0, 12);
    save();
    renderHeadPrefs();
    if (headFor() >= 0) $("#setup .summary").outerHTML = summaryHTML();
  });

  // ---------- game ----------

  const G = {
    state: "idle", // idle | count | play | paused | over
    left: 0,
    last: 0,
    rope: 0,
    q: null, // the shared question
    order: [[], []], // each side sees the choices in its own order
    qStart: 0,
    nextAt: 0, // when the next question appears; 0 while a question is open
    pausedAt: 0,
    timer: 0,
    countTimers: [],
    wake: null,
    p: [],
    ui: [],
  };

  function halfHTML() {
    return `<header class="hud">
        <span class="ava"></span>
        <b class="name"></b>
        <span class="clock"></span>
        <button type="button" class="power" disabled><span class="pi"></span><span class="pl"></span></button>
        <span class="score">0</span>
      </header>
      <div class="q"><span class="expr" dir="ltr"></span>${ICONS.speaker}</div>
      <div class="answers">${[0, 1, 2, 3]
        .map((k) => `<button type="button" class="ans" data-k="${k}"></button>`)
        .join("")}</div>
      <div class="think" hidden><i></i></div>
      <div class="toast" hidden></div>
      <div class="bubble" hidden></div>
      <div class="result" hidden></div>`;
  }

  const ICONS = {
    speaker:
      '<svg class="spk" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    freeze:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    boost:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
  };

  function buildGame() {
    G.ui = [0, 1].map((i) => {
      const half = $(`#half${i}`);
      half.innerHTML = halfHTML();
      const ui = {
        half,
        ava: half.querySelector(".ava"),
        name: half.querySelector(".name"),
        toast: half.querySelector(".toast"),
        think: half.querySelector(".think"),
        bar: half.querySelector(".think i"),
        clock: half.querySelector(".clock"),
        power: half.querySelector(".power"),
        pi: half.querySelector(".pi"),
        pl: half.querySelector(".pl"),
        score: half.querySelector(".score"),
        qbox: half.querySelector(".q"),
        expr: half.querySelector(".expr"),
        answers: [...half.querySelectorAll(".ans")],
        bubble: half.querySelector(".bubble"),
        result: half.querySelector(".result"),
      };
      // Scale only the equation so the answer buttons stay put between questions.
      // Observe both sizes to handle rotation, new tokens and late font loads.
      let available = 0;
      let natural = 0;
      const fit = new ResizeObserver((entries) => {
        for (const { target, contentRect } of entries) {
          if (target === ui.qbox) available = contentRect.width;
          else natural = contentRect.width;
        }
        ui.expr.style.transform = natural > available ? `scale(${available / natural})` : "";
      });
      fit.observe(ui.qbox);
      fit.observe(ui.expr);

      // pointerdown lets both players tap at the same moment (multi-touch).
      ui.answers.forEach((btn) =>
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          if (solo() && i === 0) return; // the robot's side
          answer(i, Number(btn.dataset.k));
        }),
      );
      // A click with no pointer (keyboard, screen reader) has detail 0. Real taps
      // already counted on pointerdown and have detail 1 or more.
      ui.answers.forEach((btn) =>
        btn.addEventListener("click", (e) => {
          if (e.detail !== 0) return;
          if (solo() && i === 0) return;
          answer(i, Number(btn.dataset.k));
        }),
      );
      // Tapping the question reads it again.
      const again = (e) => {
        if (!ui.qbox.classList.contains("speak") || G.state !== "play") return;
        e.preventDefault();
        speakQuestion();
      };
      ui.qbox.addEventListener("pointerdown", again);
      ui.qbox.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") again(e);
      });
      ui.power.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        usePower(i);
      });
      ui.power.addEventListener("click", (e) => {
        if (e.detail === 0) usePower(i);
      });
      return ui;
    });
  }

  function newPlayer() {
    return {
      score: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      best: 0,
      times: [],
      out: false, // answered wrong, waits for the next question
      frozenUntil: 0,
      boostUntil: 0,
      power: null,
    };
  }

  function startMatch() {
    clearTimers();
    G.p = [newPlayer(), newPlayer()];
    G.rope = 0;
    G.q = null;
    G.nextAt = 0;
    G.left = settings.duration;
    G.last = performance.now();
    $("#endBar").hidden = true;
    setPauseLayer(false);
    disarm();
    $("#game").classList.toggle("solo", solo());
    $("#game").classList.toggle("practice", practice());
    // Random picks a new table for every round, and the player's name shows which one.
    let table = settings.table;
    if (table === "random") {
      const pool = PR.TABLES.filter((n) => n !== G.lastRandom);
      table = G.lastRandom = pool[Math.floor(Math.random() * pool.length)];
    }
    const shown = dailyKey ? RW.dailyTable(dailyKey) : settings.table === "random" ? table : 0;
    G.pr = practice()
      ? {
          round: dailyKey ? RW.dailyRound(dailyKey) : PR.makeRound(table, loadPractice()),
          at: 0,
          redo: new Set(),
          missed: [],
        }
      : null;
    G.robotAt = 0;
    G.ui.forEach((ui, i) => {
      const p = settings.players[i];
      const robot = solo() && i === 0;
      ui.ava.innerHTML = AV.svg(robot ? "robot" : p.avatar);
      ui.think.hidden = !robot && !waitMs(i);
      ui.answers.forEach((b) => (b.tabIndex = robot ? -1 : 0));
      const speak = voiceOn() && !robot;
      ui.qbox.classList.toggle("speak", speak);
      if (speak) {
        ui.qbox.setAttribute("role", "button");
        ui.qbox.tabIndex = 0;
        ui.qbox.setAttribute("aria-label", t("hear"));
      } else {
        ui.qbox.removeAttribute("role");
        ui.qbox.removeAttribute("tabindex");
        ui.qbox.removeAttribute("aria-label");
      }
      ui.name.textContent =
        playerName(i) + (practice() && shown && i === 1 ? ` · ×${num(shown)}` : "");
      ui.result.hidden = true;
      ui.toast.hidden = true;
      ui.half.querySelectorAll(".confetti, .plus").forEach((n) => n.remove());
      ui.half.classList.remove("frozen", "boosted", "won", "lost", "out", "waiting");
      ui.expr.innerHTML = "";
      ui.answers.forEach((b) => {
        b.textContent = "";
        b.className = "ans";
      });
    });
    renderHud();
    countdown();
  }

  function countdown() {
    G.state = "count";
    const steps = [3, 2, 1, "go"];
    steps.forEach((s, n) => {
      G.countTimers.push(
        setTimeout(() => {
          G.ui.forEach((ui) => {
            ui.bubble.hidden = false;
            ui.bubble.textContent = s === "go" ? t("go") : num(s);
            ui.bubble.classList.remove("pop");
            void ui.bubble.offsetWidth;
            ui.bubble.classList.add("pop");
          });
          sfx(s === "go" ? "go" : "count");
          if (s === "go") {
            G.state = "play";
            G.last = performance.now();
            nextQuestion();
            G.countTimers.push(
              setTimeout(() => G.ui.forEach((ui) => (ui.bubble.hidden = true)), 500),
            );
          }
        }, n * 750),
      );
    });
  }

  function clearTimers() {
    G.countTimers.forEach(clearTimeout);
    G.countTimers = [];
  }

  function shuffled(list) {
    const out = list.slice();
    for (let n = out.length - 1; n > 0; n--) {
      const j = Math.floor(Math.random() * (n + 1));
      [out[n], out[j]] = [out[j], out[n]];
    }
    return out;
  }

  // Both players get the same question; each side sees the choices in its own order,
  // so nobody can copy where the other one taps.
  function nextQuestion() {
    if (practice()) {
      if (G.pr.at >= G.pr.round.length) {
        finish();
        return;
      }
      const [a, b] = G.pr.round[G.pr.at++];
      G.q = Q.fromFact("mul", a, b);
    } else {
      G.q = Q.generate({ level: settings.level, ops: settings.ops, avoid: G.q && G.q.key });
    }
    G.qStart = performance.now();
    G.nextAt = 0;
    const mark = settings.lang === "ar" ? "؟" : "?";
    const expr = G.q.tokens
      .map((tok) =>
        tok === "?"
          ? `<span class="hole">${mark}</span>`
          : `<span>${esc(typeof tok === "number" ? num(tok) : tok)}</span>`,
      )
      .join("");
    G.ui.forEach((ui, i) => {
      G.p[i].out = false;
      G.order[i] = shuffled(G.q.choices);
      ui.half.classList.remove("out");
      ui.toast.hidden = true;
      ui.expr.innerHTML = expr;
      ui.answers.forEach((b, k) => {
        b.className = "ans";
        b.textContent = num(G.order[i][k]);
      });
    });
    if (solo()) scheduleRobot();
    speakQuestion();
  }

  // ---------- read aloud ----------

  const synth =
    "speechSynthesis" in window && "SpeechSynthesisUtterance" in window
      ? window.speechSynthesis
      : null;

  function voiceOn() {
    return !!synth && settings.voice;
  }

  // "7 + ? = 12" becomes "7 plus what equals 12?" (or the Arabic words).
  function questionWords(q) {
    const words = {
      "+": t("sayAdd"),
      "−": t("saySub"),
      "×": t("sayMul"),
      "÷": t("sayDiv"),
      "=": t("sayEq"),
      "?": t("sayWhat"),
    };
    const text = q.tokens
      .map((tok) => (typeof tok === "number" ? String(tok) : words[tok] || tok))
      .join(" ");
    return text + (settings.lang === "ar" ? "؟" : "?");
  }

  // Phones and browsers ship many voices. Prefer voices that run on the device (they
  // work offline), then natural-sounding ones, and keep the old robotic and novelty
  // voices below any natural online voice.
  // <voice-ranking>
  const NATURAL = /natural|neural|enhanced|premium|online|wavenet|siri/i;
  const GOOD_ENGINE = /google|samsung|microsoft|apple/i;
  const ROBOTIC =
    /espeak|compact|eloquence|pico|robot|zarvox|trinoids|whisper|wobble|bells|boing|bubbles|cellos|organ|jester|superstar|bad news|good news|bahh|albert|fred|junior|ralph/i;
  const PREFERRED = { en: ["en-us", "en-gb", "en-au"], ar: ["ar-sa", "ar-ae", "ar-eg", "ar-xa"] };
  const LOCAL_BONUS = 30;
  const ROBOTIC_PENALTY = 100;

  const voiceKey = (v) => v.voiceURI || v.name;

  function voiceScore(v, lang) {
    const code = String(v.lang || "")
      .toLowerCase()
      .replace("_", "-");
    if (!code.startsWith(lang)) return -Infinity;
    let score = 0;
    const rank = PREFERRED[lang].indexOf(code);
    if (rank >= 0) score += 3 - rank;
    if (NATURAL.test(v.name)) score += 6;
    if (GOOD_ENGINE.test(v.name)) score += 3;
    if (v.localService) score += LOCAL_BONUS;
    if (ROBOTIC.test(v.name)) score -= ROBOTIC_PENALTY;
    return score;
  }

  // Usable voices for a language, best first. Offline, only on-device voices count;
  // `failed` holds the keys of voices that already failed to speak.
  function rankVoices(voices, lang, { online = true, failed = new Set() } = {}) {
    return voices
      .map((v) => ({ v, score: voiceScore(v, lang) }))
      .filter(({ v, score }) => score > -Infinity && !failed.has(voiceKey(v)))
      .filter(({ v }) => online || v.localService)
      .sort((a, b) => b.score - a.score)
      .map(({ v }) => v);
  }
  // </voice-ranking>

  const voiceCache = {};
  const failedVoices = new Set();
  // Set when speech failed for a language and no other voice is left to try.
  const speechBroken = {};

  function bestVoice(lang) {
    if (lang in voiceCache) return voiceCache[lang];
    const voices = synth ? synth.getVoices() : [];
    if (!voices.length) return null; // not loaded yet; try again next time
    const online = navigator.onLine !== false;
    voiceCache[lang] = rankVoices(voices, lang, { online, failed: failedVoices })[0] || null;
    return voiceCache[lang];
  }

  // Voices or connectivity changed: forget old rankings and give failed voices another chance.
  function resetVoices(forgiveFailures) {
    delete voiceCache.en;
    delete voiceCache.ar;
    if (forgiveFailures) {
      failedVoices.clear();
      delete speechBroken.en;
      delete speechBroken.ar;
    }
    voiceNotice();
  }

  if (synth && synth.addEventListener) {
    synth.addEventListener("voiceschanged", () => resetVoices(true));
  }
  window.addEventListener("online", () => resetVoices(true));
  window.addEventListener("offline", () => resetVoices(false));

  function speechLang() {
    return settings.lang === "ar" ? "ar" : "en";
  }

  // Tell the parent when the phone has no voice for the chosen language.
  function voiceNotice() {
    const note = $("#voiceNotice");
    if (!note) return;
    const lang = speechLang();
    const missing =
      voiceOn() && synth.getVoices().length > 0 && (!bestVoice(lang) || !!speechBroken[lang]);
    note.textContent = missing ? t("noVoice") : "";
    note.hidden = !missing;
  }

  let speakId = 0;

  // If a voice fails, remember it and retry the same text once with the next best one.
  function speak(text, retried = false) {
    if (!synth) return;
    synth.cancel();
    const id = ++speakId;
    const lang = speechLang();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "ar" ? "ar-SA" : "en-US";
    const voice = bestVoice(lang);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    u.rate = 0.95;
    u.pitch = 1;
    u.onstart = () => {
      if (id === speakId && speechBroken[lang]) {
        delete speechBroken[lang];
        voiceNotice();
      }
    };
    u.onerror = (e) => {
      if (e.error === "canceled" || e.error === "interrupted" || id !== speakId) return;
      if (voice) failedVoices.add(voiceKey(voice));
      delete voiceCache[lang];
      if (!retried && bestVoice(lang)) {
        speak(text, true);
        return;
      }
      speechBroken[lang] = true;
      voiceNotice();
    };
    synth.speak(u);
  }

  function speakQuestion() {
    if (voiceOn() && G.q && !G.nextAt) speak(questionWords(G.q));
  }

  function hush() {
    if (synth) synth.cancel();
  }

  // ---------- robot ----------

  // When the robot will answer the current question. It slows down when it is
  // far ahead and speeds up a little when the child is far ahead, so matches stay close.
  function scheduleRobot() {
    let secs = ROBOT_SECS[settings.level] * ROBOT_PACE[settings.robot];
    if (G.q.op === "mul" || G.q.op === "div") secs *= 1.15;
    if (G.rope >= 4) secs *= 1.3;
    else if (G.rope <= -4) secs *= 0.9;
    secs *= 0.75 + Math.random() * 0.5;
    if (voiceOn()) secs += 1.2; // give the child time to hear the question
    G.robotFrom = G.qStart;
    G.robotAt = G.qStart + secs * 1000;
  }

  function robotMove(now) {
    const r = G.p[0];
    if (!G.robotAt || G.nextAt || r.out || !G.q) return;
    if (r.frozenUntil > now) {
      // Frozen: it picks up where it left off once the ice melts.
      if (G.robotAt < r.frozenUntil + 400) G.robotAt = r.frozenUntil + 400;
      return;
    }
    if (now < G.robotAt) return;
    G.robotAt = 0;
    const right = Math.random() < ROBOT_AIM[settings.robot];
    const order = G.order[0];
    const wrongs = order.map((v, k) => k).filter((k) => order[k] !== G.q.answer);
    const k = right ? order.indexOf(G.q.answer) : wrongs[Math.floor(Math.random() * wrongs.length)];
    answer(0, k);
  }

  function toast(i, text, kind) {
    const el = G.ui[i].toast;
    el.textContent = text;
    el.className = `toast ${kind}`;
    el.hidden = false;
  }

  // A "+1" that floats up from the button that scored.
  function floatPoints(i, btn, pts) {
    const half = G.ui[i].half;
    const a = btn.getBoundingClientRect();
    const h = half.getBoundingClientRect();
    const el = document.createElement("span");
    el.className = "plus";
    el.textContent = `+${num(pts)}`;
    // The top half is turned around, so measure from its far corner.
    const turned = i === 0 && !solo();
    const x = turned ? h.right - (a.left + a.width / 2) : a.left + a.width / 2 - h.left;
    const y = turned ? h.bottom - (a.top + a.height / 2) : a.top + a.height / 2 - h.top;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    half.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  function bump(el) {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function showRight(i) {
    const k = G.order[i].indexOf(G.q.answer);
    const btn = G.ui[i].answers[k];
    if (!btn.classList.contains("ok")) btn.classList.add("show");
  }

  // ---------- practice ----------

  function loadPractice() {
    try {
      return PR.parseStats(localStorage.getItem(PRACTICE_KEY));
    } catch (e) {
      return {};
    }
  }

  function savePractice(stats) {
    try {
      localStorage.setItem(PRACTICE_KEY, JSON.stringify(stats));
    } catch (e) {
      /* storage full or blocked: practice still works for this round */
    }
  }

  // No lockout and no rival in practice: a miss shows the right answer, and a
  // missed or slow fact comes back a few questions later.
  function practiceAnswer(i, k, now) {
    const p = G.p[i];
    const ui = G.ui[i];
    const btn = ui.answers[k];
    const [a, b] = G.pr.round[G.pr.at - 1];
    const right = G.order[i][k] === G.q.answer;
    const ms = now - G.qStart;
    const stats = loadPractice();
    const again = PR.record(stats, a, b, right, ms);
    savePractice(stats);
    const key = PR.factKey(...PR.orderForKey(a, b));
    // The daily challenge keeps its ten questions, so every phone plays the same one.
    if (again && !dailyKey && !G.pr.redo.has(key)) {
      G.pr.redo.add(key);
      G.pr.round.splice(Math.min(G.pr.at + 3, G.pr.round.length), 0, [b, a]);
    }
    if (right) {
      p.score++;
      p.correct++;
      p.streak++;
      p.best = Math.max(p.best, p.streak);
      p.times.push(ms);
      btn.classList.add("ok");
      floatPoints(i, btn, 1);
      bump(ui.score);
      sfx("ok");
      buzz(25);
      G.nextAt = now + PRACTICE_RIGHT_MS;
    } else {
      p.wrong++;
      p.streak = 0;
      if (!G.pr.missed.includes(key)) G.pr.missed.push(key);
      btn.classList.add("bad");
      showRight(i);
      toast(i, fill(t(dailyKey ? "dailyAnswer" : "practiceAgain"), { n: G.q.answer }), "wait");
      sfx("bad");
      G.nextAt = now + PRACTICE_WRONG_MS;
    }
    renderHud();
  }

  function practiceResult(ui, p) {
    const total = p.correct + p.wrong;
    const avg = p.times.length ? p.times.reduce((x, y) => x + y, 0) / p.times.length / 1000 : 0;
    const missed = G.pr.missed
      .slice(0, 4)
      .map((key) => {
        const [a, b] = key.split("x").map(Number);
        return `<li dir="ltr">${num(a)} × ${num(b)} = ${num(a * b)}</li>`;
      })
      .join("");
    const great = total && p.correct / total >= 0.8;
    const gain = awardMatch(-1);
    ui.half.classList.add("won");
    ui.result.innerHTML = `${great ? CROWN : ""}<span class="rava">${AV.svg(
      settings.players[1].avatar,
    )}</span>
      <h2>${esc(t(dailyKey ? "dailyTitle" : great ? "practiceGreat" : "practiceDone"))}</h2>
      ${rewardHTML(gain, 1)}
      <dl>
        <div><dt>${esc(t("correct"))}</dt><dd>${num(p.correct)}/${num(total)}</dd></div>
        <div><dt>${esc(t("best"))}</dt><dd>${num(p.best)}</dd></div>
        <div><dt>${esc(t("avg"))}</dt><dd>${p.times.length ? num(avg.toFixed(1)) + " " + esc(t("sec")) : "–"}</dd></div>
      </dl>
      ${missed ? `<p class="next">${esc(t("practiceNext"))}</p><ul class="facts">${missed}</ul>` : ""}`;
    ui.result.hidden = false;
    ui.toast.hidden = true;
    if (great) confetti(ui.half);
  }

  function answer(i, k) {
    const now = performance.now();
    const p = G.p[i];
    if (G.state !== "play" || !p || !G.q || G.nextAt || p.out || p.frozenUntil > now) return;
    if (now < G.qStart + waitMs(i)) return; // the other player's head start
    if (practice()) {
      practiceAnswer(i, k, now);
      return;
    }
    const ui = G.ui[i];
    const btn = ui.answers[k];
    const other = G.p[1 - i];

    if (G.order[i][k] === G.q.answer) {
      // First right answer takes the point for both.
      const pts = p.boostUntil > now ? 2 : 1;
      p.score += pts;
      p.correct++;
      p.streak++;
      p.best = Math.max(p.best, p.streak);
      p.times.push(now - G.qStart);
      other.streak = 0;
      G.rope = Math.max(-TARGET, Math.min(TARGET, G.rope + (i === 0 ? pts : -pts)));
      btn.classList.add("ok");
      showRight(1 - i);
      floatPoints(i, btn, pts);
      bump(ui.score);
      if (!other.out) toast(1 - i, t("tooSlow"), "slow");
      sfx("ok");
      buzz(25);
      if (settings.powers && !(solo() && i === 0) && !p.power && p.streak % 3 === 0) {
        p.power = Math.random() < 0.5 ? "freeze" : "boost";
        sfx("power");
      }
      G.nextAt = now + RIGHT_PAUSE_MS;
      renderHud();
      if (Math.abs(G.rope) >= TARGET) finish();
    } else {
      // A wrong answer locks this player out until the next question.
      p.wrong++;
      p.streak = 0;
      p.out = true;
      btn.classList.add("bad");
      ui.half.classList.add("out");
      if (!other.out) toast(i, t("outWait"), "wait");
      sfx("bad");
      buzz(60);
      if (other.out) {
        G.ui.forEach((u) => (u.toast.hidden = true));
        showRight(0);
        showRight(1);
        G.nextAt = now + WRONG_PAUSE_MS;
      }
      renderHud();
    }
  }

  function usePower(i) {
    const p = G.p[i];
    if (G.state !== "play" || !p || !p.power) return;
    const now = performance.now();
    if (p.power === "freeze") {
      const other = G.p[1 - i];
      other.frozenUntil = Math.max(other.frozenUntil, now) + FREEZE_MS;
      sfx("freeze");
      buzz([40, 40, 40]);
    } else {
      p.boostUntil = now + BOOST_MS;
      sfx("power");
    }
    p.power = null;
    renderHud();
  }

  function renderHud() {
    const now = performance.now();
    const pos = 50 + (G.rope / TARGET) * 50;
    document.querySelectorAll("#game .star").forEach((s) => (s.style.top = `${pos}%`));
    G.ui.forEach((ui, i) => {
      const p = G.p[i];
      if (!p) return;
      ui.score.textContent = num(p.score);
      ui.clock.textContent = G.pr
        ? `${num(Math.min(G.pr.at, G.pr.round.length))}/${num(G.pr.round.length)}`
        : clock(G.left);
      ui.clock.classList.toggle("low", G.left <= 10 && G.state === "play");
      const frozen = p.frozenUntil > now;
      const boosted = p.boostUntil > now;
      ui.half.classList.toggle("frozen", frozen);
      ui.half.classList.toggle("boosted", boosted);
      ui.half.dataset.flag = frozen ? t("frozen") : boosted ? t("boosted") : "";
      if (p.power) {
        ui.power.disabled = false;
        ui.power.classList.add("ready");
        ui.pi.innerHTML = ICONS[p.power];
        ui.pl.textContent = t(p.power);
      } else {
        ui.power.disabled = true;
        ui.power.classList.remove("ready");
        const filled = settings.powers ? p.streak % 3 : 0;
        ui.pi.innerHTML = [0, 1, 2]
          .map((n) => `<i class="dot${n < filled ? " on" : ""}"></i>`)
          .join("");
        ui.pl.textContent = "";
        ui.power.hidden = !settings.powers || (solo() && i === 0) || practice();
      }
    });
    G.ui.forEach((ui, i) => {
      const wait = waitMs(i);
      if (!wait) return;
      const open = G.state === "play" && G.q && !G.nextAt;
      const left = open ? Math.max(0, G.qStart + wait - now) : 0;
      ui.half.classList.toggle("waiting", left > 0);
      ui.bar.style.width = `${(left / wait) * 100}%`;
    });
    if (solo()) {
      const ui = G.ui[0];
      const busy = G.state === "play" && G.robotAt && !G.nextAt;
      const share = busy ? (now - G.robotFrom) / (G.robotAt - G.robotFrom) : 0;
      ui.bar.style.width = `${Math.max(0, Math.min(1, share)) * 100}%`;
    }
  }

  function tick() {
    const now = performance.now();
    if (G.state === "play") {
      const before = Math.ceil(G.left);
      if (!practice()) G.left -= (now - G.last) / 1000; // practice has no clock
      const after = Math.ceil(G.left);
      if (after < before && after >= 1 && after <= 5) sfx("count");
      if (G.nextAt && now >= G.nextAt) nextQuestion();
      else if (solo()) robotMove(now);
      if (G.left <= 0) {
        G.left = 0;
        finish();
      }
      renderHud();
    }
    G.last = now;
  }

  function setPauseLayer(open) {
    $("#pauseLayer").hidden = !open;
    for (const selector of ["#half0", "#half1", "#pauseBtn", "#endBar"]) {
      $(selector).inert = open;
    }
  }

  function pause() {
    if (G.state !== "play" && G.state !== "count") return;
    if (G.state === "count") {
      clearTimers();
      G.ui.forEach((ui) => (ui.bubble.hidden = true));
      G.resumeToCount = true;
    } else {
      G.resumeToCount = false;
    }
    G.state = "paused";
    G.pausedAt = performance.now();
    hush();
    disarm();
    setPauseLayer(true);
    $("#resumeBtn").focus({ preventScroll: true });
  }

  function resume() {
    if (G.state !== "paused") return;
    disarm();
    setPauseLayer(false);
    $("#pauseBtn").focus({ preventScroll: true });
    if (G.resumeToCount) {
      countdown();
      return;
    }
    const gap = performance.now() - G.pausedAt;
    if (G.nextAt) G.nextAt += gap;
    if (G.robotAt) {
      G.robotAt += gap;
      G.robotFrom += gap;
    }
    G.qStart += gap;
    G.p.forEach((p) => {
      if (p.frozenUntil) p.frozenUntil += gap;
      if (p.boostUntil) p.boostUntil += gap;
    });
    G.last = performance.now();
    G.state = "play";
    speakQuestion();
  }

  function finish() {
    if (G.state === "over") return;
    G.state = "over";
    hush();
    clearTimers();
    if (G.pr) {
      practiceResult(G.ui[1], G.p[1]);
      renderHud();
      sfx("win");
      $("#endBar").hidden = false;
      return;
    }
    const [a, b] = G.p;
    let winner = -1;
    if (G.rope >= TARGET) winner = 0;
    else if (G.rope <= -TARGET) winner = 1;
    else if (a.score !== b.score) winner = a.score > b.score ? 0 : 1;
    const gain = awardMatch(winner);

    G.ui.forEach((ui, i) => {
      const p = G.p[i];
      const avg = p.times.length ? p.times.reduce((x, y) => x + y, 0) / p.times.length / 1000 : 0;
      const robot = solo() && i === 0;
      const title = robot
        ? t(winner === -1 ? "robotDraw" : winner === 0 ? "robotWins" : "robotLoses")
        : winner === -1
          ? t("draw")
          : winner === i
            ? t("win")
            : t("lose");
      ui.half.classList.remove("frozen", "boosted", "out");
      ui.half.classList.add(winner === i ? "won" : "lost");
      ui.result.innerHTML = `${winner === i ? CROWN : ""}<span class="rava">${AV.svg(
        robot ? "robot" : settings.players[i].avatar,
      )}</span>
        <h2>${esc(title)}</h2>
        ${robot ? "" : rewardHTML(gain, i)}
        <dl>
          <div><dt>${esc(t("correct"))}</dt><dd>${num(p.correct)}</dd></div>
          <div><dt>${esc(t("wrong"))}</dt><dd>${num(p.wrong)}</dd></div>
          <div><dt>${esc(t("best"))}</dt><dd>${num(p.best)}</dd></div>
          <div><dt>${esc(t("avg"))}</dt><dd>${p.times.length ? num(avg.toFixed(1)) + " " + esc(t("sec")) : "–"}</dd></div>
        </dl>`;
      ui.result.hidden = false;
      ui.toast.hidden = true;
      if ((winner === i || winner === -1) && !robot) confetti(ui.half);
    });
    renderHud();
    sfx("win");
    $("#endBar").hidden = false;
  }

  const CROWN =
    '<svg class="crown" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 34 8 8l14 14L32 4l10 18L56 8l4 26z" fill="#ffd23f" stroke="#1f2430" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="24" r="4" fill="#ff5b4f"/></svg>';
  const CONFETTI = ["#ffd23f", "#2bb34f", "#ffffff", "#ff9f1c", "#b388ff"];

  function confetti(half) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let n = 0; n < 28; n++) {
      const c = document.createElement("i");
      c.className = "confetti";
      c.style.left = `${Math.random() * 100}%`;
      c.style.background = CONFETTI[n % CONFETTI.length];
      c.style.animationDelay = `${Math.random() * 0.8}s`;
      c.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
      c.style.setProperty("--spin", `${Math.random() < 0.5 ? -1 : 1}`);
      half.appendChild(c);
    }
  }

  async function keepAwake() {
    try {
      if (!("wakeLock" in navigator)) return;
      const lock = await navigator.wakeLock.request("screen");
      // Left for the menu while we waited, or another request won: let this one go.
      if (G.state === "idle" || G.wake) {
        lock.release().catch(() => {});
        return;
      }
      // The browser drops the lock when the page is hidden; forget it so it can be asked again.
      lock.addEventListener("release", () => {
        if (G.wake === lock) G.wake = null;
      });
      G.wake = lock;
    } catch {
      /* no wake lock; the screen may dim */
    }
  }

  function showGame() {
    if (openSheet || G.state !== "idle") return;
    unlockAudio();
    $("#menu").hidden = true;
    $("#game").hidden = false;
    document.body.classList.add("playing");
    try {
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
      }
    } catch {
      /* fullscreen not allowed here */
    }
    keepAwake();
    pushHistory("game");
    if (!G.timer) G.timer = setInterval(tick, 50);
    startMatch();
  }

  function leaveToMenu() {
    showMenu();
    popHistory();
  }

  function showMenu() {
    G.state = "idle";
    dailyKey = null;
    hush();
    disarm();
    setPauseLayer(false);
    clearTimers();
    clearInterval(G.timer);
    G.timer = 0;
    $("#game").hidden = true;
    $("#menu").hidden = false;
    document.body.classList.remove("playing");
    try {
      if (G.wake) G.wake.release();
      if (document.fullscreenElement && document.exitFullscreen)
        document.exitFullscreen().catch(() => {});
    } catch {
      /* ignore */
    }
    G.wake = null;
    renderMenu();
  }

  $("#playBtn").addEventListener("click", () => {
    dailyKey = null;
    showGame();
  });
  $("#pauseBtn").addEventListener("click", pause);
  $("#resumeBtn").addEventListener("click", resume);
  // Only the latest destructive choice can be confirmed.
  let armedButton = null;
  let armedTimeout = 0;
  function confirmTap(btn, action) {
    if (G.state !== "paused") return;
    if (armedButton === btn) {
      disarm();
      action();
      return;
    }
    disarm();
    armedButton = btn;
    armedButton.dataset.armed = "1";
    armedButton.textContent = t("sure");
    armedTimeout = setTimeout(disarm, 3000);
  }

  function disarm() {
    clearTimeout(armedTimeout);
    armedTimeout = 0;
    if (!armedButton) return;
    delete armedButton.dataset.armed;
    armedButton.textContent = t(armedButton.dataset.t);
    armedButton = null;
  }

  $("#restartBtn").addEventListener("click", (e) => confirmTap(e.currentTarget, startMatch));
  $("#menuBtn").addEventListener("click", (e) => confirmTap(e.currentTarget, leaveToMenu));
  $("#rematchBtn").addEventListener("click", startMatch);
  $("#endMenuBtn").addEventListener("click", leaveToMenu);
  window.addEventListener("popstate", () => {
    if (openSheet) {
      hideSheet(true);
      return;
    }
    if ($("#game").hidden) return;
    if (G.state === "play" || G.state === "count") {
      pause();
      pushHistory("game");
    } else {
      showMenu();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (G.state !== "idle" && !G.wake) keepAwake();
  });
  document.addEventListener("contextmenu", (e) => {
    if (document.body.classList.contains("playing")) e.preventDefault();
  });

  // ---------- boot ----------

  settings = sanitize(readStored());
  buildGame();
  renderMenu();
  if (!settings.seenHelp) showSheet("#helpLayer");

  try {
    if (
      "serviceWorker" in navigator &&
      location.protocol === "https:" &&
      window.Capacitor?.isNativePlatform?.() !== true
    ) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  } catch {
    /* service workers are not available in every frame */
  }
}
