/*
 * Number Clash: two-player math duel on one screen.
 */
{
  const Q = window.NumberClashQuestions;
  const STR = window.NumberClashStrings;
  const AV = window.NumberClashAvatars;

  const STORE_KEY = "numberClash.settings.v1";
  const LEVELS = ["easy", "medium", "hard", "expert"];
  const AGES = [{ a: 5, b: 6 }, { a: 7, b: 8 }, { a: 9, b: 10 }, { a: 11 }];
  const OPS = ["add", "sub", "mul", "div"];
  const DURATIONS = [60, 90, 120];
  const TARGET = 10; // steps from the middle to a gate
  const FREEZE_MS = 3000;
  const BOOST_MS = 6000;
  const WRONG_PAUSE_MS = 1100;
  const RIGHT_PAUSE_MS = 750;
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  const $ = (s) => document.querySelector(s);

  const defaults = () => ({
    lang: "en",
    digits: "western",
    sound: true,
    duration: 90,
    powers: true,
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
    if (typeof raw.powers === "boolean") s.powers = raw.powers;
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
  const playerName = (i) => settings.players[i].name.trim() || t(i ? "p2" : "p1");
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

  function playerCard(p, i) {
    const avatars = AV.list
      .map(
        (a) =>
          `<button type="button" class="av" data-act="avatar" data-p="${i}" data-v="${a}" aria-pressed="${
            p.avatar === a
          }" aria-label="${esc(t("av_" + a))}">${AV.svg(a)}</button>`,
      )
      .join("");
    return `<article class="card p${i}">
      <h2>${esc(t(i ? "p2" : "p1"))} <small>${esc(t(i ? "seatBottom" : "seatTop"))}</small></h2>
      <label class="field"><span>${esc(t("name"))}</span>
        <input id="name${i}" data-p="${i}" maxlength="12" autocomplete="off" value="${esc(
          p.name,
        )}" placeholder="${esc(t(i ? "p2" : "p1"))}"></label>
      <div class="lbl" id="avatarsLabel${i}">${esc(t("avatar"))}</div>
      <div class="avatars" role="group" aria-labelledby="avatarsLabel${i}">${avatars}</div>
    </article>`;
  }

  function setupCard() {
    const levels = LEVELS.map(
      (l, k) =>
        `<button type="button" class="chip" data-act="level" data-v="${l}" aria-pressed="${
          settings.level === l
        }"><b>${esc(t(l))}</b><small>${esc(fill(t(AGES[k].b ? "ages" : "agesUp"), AGES[k]))}</small></button>`,
    ).join("");
    const ops = OPS.map(
      (o) =>
        `<button type="button" class="chip op" data-act="op" data-v="${o}" aria-pressed="${settings.ops.includes(
          o,
        )}"><span class="sym">${Q.SYMBOL[o]}</span>${esc(t(o))}</button>`,
    ).join("");
    return `<article class="card setup">
      <div class="lbl" id="levelLabel">${esc(t("level"))}</div>
      <div class="levels" role="group" aria-labelledby="levelLabel">${levels}</div>
      <div class="lbl" id="opsLabel">${esc(t("ops"))}</div>
      <div class="ops" role="group" aria-labelledby="opsLabel">${ops}</div>
    </article>`;
  }

  function renderHero() {
    const [a, b] = settings.players;
    $("#heroArena").innerHTML =
      `<span class="hav h0">${AV.svg(a.avatar)}</span>` +
      `<span class="vs">${settings.lang === "ar" ? "ضد" : "VS"}</span>` +
      `<span class="hav h1">${AV.svg(b.avatar)}</span>`;
  }

  function applyLang() {
    const root = document.documentElement;
    root.lang = settings.lang;
    root.dir = settings.lang === "ar" ? "rtl" : "ltr";
    document.title = t("title");
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
    $("#pauseBtn").setAttribute("aria-label", t("pause"));
  }

  function showStep(players, focus = true) {
    $("#menu").dataset.step = players ? "players" : "rules";
    $("#rulesStep").hidden = players;
    $("#playersStep").hidden = !players;
    $("#backBtn").hidden = !players;
    $("#quickBtn").hidden = players;
    $("#nextBtn").hidden = players;
    $("#playBtn").hidden = !players;
    for (const [id, active] of [
      ["progressRules", !players],
      ["progressPlayers", players],
    ]) {
      if (active) $("#" + id).setAttribute("aria-current", "step");
      else $("#" + id).removeAttribute("aria-current");
    }
    $("#opsNotice").textContent = "";
    if (focus) $(players ? "#playersTitle" : "#rulesTitle").focus();
  }

  function renderMenu() {
    applyLang();
    $("#segLang").setAttribute("aria-label", t("language"));
    $("#wizardProgress").setAttribute("aria-label", t("setup"));
    $("#progressRules b").textContent = num(1);
    $("#progressPlayers b").textContent = num(2);
    for (const [id, key] of [
      ["Digits", "digits"],
      ["Time", "time"],
      ["Powers", "powers"],
      ["Sound", "sound"],
    ]) {
      const control = $("#seg" + id);
      control.setAttribute("role", "group");
      control.setAttribute("aria-label", t(key));
    }
    $("#matchSummary").textContent = [
      t(settings.level),
      settings.ops.map((op) => t(op)).join(" + "),
      clock(settings.duration),
    ].join(" · ");
    $("#opsNotice").textContent = "";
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
    $("#setup").innerHTML = setupCard();
    $("#players").innerHTML = settings.players.map(playerCard).join("");
    renderHero();
  }

  $("#menu").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const { act, v } = b.dataset;
    const p = settings.players[Number(b.dataset.p)];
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
      case "avatar":
        p.avatar = v;
        break;
      case "level":
        settings.level = v;
        break;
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
      `#menu button[data-act="${act}"][data-v="${v}"]${b.dataset.p ? `[data-p="${b.dataset.p}"]` : ""}`,
    );
    if (again) again.focus({ preventScroll: true });
  });

  $("#menu").addEventListener("input", (e) => {
    const el = e.target;
    if (!el.matches("input[data-p]")) return;
    settings.players[Number(el.dataset.p)].name = el.value.slice(0, 12);
    save();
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
        <span class="who"><b class="name"></b><small class="lvl"></small></span>
        <span class="clock"></span>
        <button type="button" class="power" disabled><span class="pi"></span><span class="pl"></span></button>
        <span class="score">0</span>
      </header>
      <div class="q"><span class="expr" dir="ltr"></span></div>
      <div class="answers">${[0, 1, 2, 3]
        .map((k) => `<button type="button" class="ans" data-k="${k}"></button>`)
        .join("")}</div>
      <div class="bubble" hidden></div>
      <div class="result" hidden></div>`;
  }

  const ICONS = {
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
        lvl: half.querySelector(".lvl"),
        clock: half.querySelector(".clock"),
        power: half.querySelector(".power"),
        pi: half.querySelector(".pi"),
        pl: half.querySelector(".pl"),
        score: half.querySelector(".score"),
        expr: half.querySelector(".expr"),
        answers: [...half.querySelectorAll(".ans")],
        bubble: half.querySelector(".bubble"),
        result: half.querySelector(".result"),
      };
      // pointerdown lets both players tap at the same moment (multi-touch).
      ui.answers.forEach((btn) =>
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          answer(i, Number(btn.dataset.k));
        }),
      );
      ui.answers.forEach((btn) =>
        btn.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            answer(i, Number(btn.dataset.k));
          }
        }),
      );
      ui.power.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        usePower(i);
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
    $("#pauseLayer").hidden = true;
    G.ui.forEach((ui, i) => {
      const p = settings.players[i];
      ui.ava.innerHTML = AV.svg(p.avatar);
      ui.name.textContent = playerName(i);
      ui.lvl.textContent = t(settings.level);
      ui.result.hidden = true;
      ui.half.classList.remove("frozen", "boosted", "won", "lost", "out");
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
    G.q = Q.generate({ level: settings.level, ops: settings.ops, avoid: G.q && G.q.key });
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
      ui.expr.innerHTML = expr;
      ui.answers.forEach((b, k) => {
        b.className = "ans";
        b.textContent = num(G.order[i][k]);
      });
    });
  }

  function showRight(i) {
    const k = G.order[i].indexOf(G.q.answer);
    const btn = G.ui[i].answers[k];
    if (!btn.classList.contains("ok")) btn.classList.add("show");
  }

  function answer(i, k) {
    const now = performance.now();
    const p = G.p[i];
    if (G.state !== "play" || !p || !G.q || G.nextAt || p.out || p.frozenUntil > now) return;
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
      sfx("ok");
      if (settings.powers && !p.power && p.streak % 3 === 0) {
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
      sfx("bad");
      buzz(60);
      if (other.out) {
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
      ui.clock.textContent = clock(G.left);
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
        ui.power.hidden = !settings.powers;
      }
    });
  }

  function tick() {
    const now = performance.now();
    if (G.state === "play") {
      G.left -= (now - G.last) / 1000;
      if (G.nextAt && now >= G.nextAt) nextQuestion();
      if (G.left <= 0) {
        G.left = 0;
        finish();
      }
      renderHud();
    }
    G.last = now;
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
    $("#pauseLayer").hidden = false;
    $("#resumeBtn").focus({ preventScroll: true });
  }

  function resume() {
    if (G.state !== "paused") return;
    $("#pauseLayer").hidden = true;
    if (G.resumeToCount) {
      countdown();
      return;
    }
    const gap = performance.now() - G.pausedAt;
    if (G.nextAt) G.nextAt += gap;
    G.qStart += gap;
    G.p.forEach((p) => {
      if (p.frozenUntil) p.frozenUntil += gap;
      if (p.boostUntil) p.boostUntil += gap;
    });
    G.last = performance.now();
    G.state = "play";
  }

  function finish() {
    if (G.state === "over") return;
    G.state = "over";
    clearTimers();
    const [a, b] = G.p;
    let winner = -1;
    if (G.rope >= TARGET) winner = 0;
    else if (G.rope <= -TARGET) winner = 1;
    else if (a.score !== b.score) winner = a.score > b.score ? 0 : 1;

    G.ui.forEach((ui, i) => {
      const p = G.p[i];
      const avg = p.times.length ? p.times.reduce((x, y) => x + y, 0) / p.times.length / 1000 : 0;
      const title = winner === -1 ? t("draw") : winner === i ? t("win") : t("lose");
      ui.half.classList.remove("frozen", "boosted", "out");
      ui.half.classList.add(winner === i ? "won" : "lost");
      ui.result.innerHTML = `<span class="rava">${AV.svg(settings.players[i].avatar)}</span>
        <h2>${esc(title)}</h2>
        <dl>
          <div><dt>${esc(t("correct"))}</dt><dd>${num(p.correct)}</dd></div>
          <div><dt>${esc(t("wrong"))}</dt><dd>${num(p.wrong)}</dd></div>
          <div><dt>${esc(t("best"))}</dt><dd>${num(p.best)}</dd></div>
          <div><dt>${esc(t("avg"))}</dt><dd>${p.times.length ? num(avg.toFixed(1)) + " " + esc(t("sec")) : "–"}</dd></div>
        </dl>`;
      ui.result.hidden = false;
    });
    renderHud();
    sfx("win");
    $("#endBar").hidden = false;
  }

  async function keepAwake() {
    try {
      if ("wakeLock" in navigator) G.wake = await navigator.wakeLock.request("screen");
    } catch {
      G.wake = null;
    }
  }

  function showGame() {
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
    if (!G.timer) G.timer = setInterval(tick, 50);
    startMatch();
  }

  function showMenu() {
    G.state = "idle";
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
    showStep(false);
  }

  $("#nextBtn").addEventListener("click", () => showStep(true));
  $("#backBtn").addEventListener("click", () => showStep(false));
  $("#quickBtn").addEventListener("click", showGame);
  $("#playBtn").addEventListener("click", showGame);
  $("#pauseBtn").addEventListener("click", pause);
  $("#resumeBtn").addEventListener("click", resume);
  $("#restartBtn").addEventListener("click", startMatch);
  $("#menuBtn").addEventListener("click", showMenu);
  $("#rematchBtn").addEventListener("click", startMatch);
  $("#endMenuBtn").addEventListener("click", showMenu);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (G.state === "paused" && !G.wake) keepAwake();
  });
  document.addEventListener("contextmenu", (e) => {
    if (document.body.classList.contains("playing")) e.preventDefault();
  });

  // ---------- boot ----------

  function start(data) {
    settings = sanitize((data && data.settings) || readStored());
    buildGame();
    renderMenu();
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ settings }));
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});

  try {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  } catch {
    /* service workers are not available in every frame */
  }
}
