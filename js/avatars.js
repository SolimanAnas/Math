/*
 * Original animal characters for Number Clash, drawn as inline SVG.
 */
(function (root) {
  "use strict";

  const eye = (x, y, r = 6) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#1f2430"/>` +
    `<circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;

  const smile = (y, w = 10) =>
    `<path d="M${50 - w} ${y} Q50 ${y + w * 0.9} ${50 + w} ${y}" fill="none" stroke="#1f2430" stroke-width="3.5" stroke-linecap="round"/>`;

  const cheeks = (y, color = "#ff8fa3") =>
    `<circle cx="27" cy="${y}" r="5" fill="${color}" opacity=".7"/><circle cx="73" cy="${y}" r="5" fill="${color}" opacity=".7"/>`;

  const ART = {
    fox:
      `<path d="M14 12 L40 34 L20 46Z M86 12 L60 34 L80 46Z" fill="#f26b1d"/>` +
      `<path d="M20 20 L34 34 L24 40Z M80 20 L66 34 L76 40Z" fill="#ffd2b0"/>` +
      `<path d="M50 90 C24 90 12 66 16 44 C22 30 36 26 50 26 C64 26 78 30 84 44 C88 66 76 90 50 90Z" fill="#f26b1d"/>` +
      `<path d="M50 90 C34 90 22 76 22 62 C32 64 42 70 50 78 C58 70 68 64 78 62 C78 76 66 90 50 90Z" fill="#fff6ee"/>` +
      eye(37, 54) +
      eye(63, 54) +
      `<ellipse cx="50" cy="74" rx="6" ry="4.5" fill="#1f2430"/>`,
    panda:
      `<circle cx="22" cy="24" r="13" fill="#1f2430"/><circle cx="78" cy="24" r="13" fill="#1f2430"/>` +
      `<circle cx="50" cy="56" r="38" fill="#fff"/>` +
      `<ellipse cx="35" cy="52" rx="10" ry="13" transform="rotate(25 35 52)" fill="#1f2430"/>` +
      `<ellipse cx="65" cy="52" rx="10" ry="13" transform="rotate(-25 65 52)" fill="#1f2430"/>` +
      `<circle cx="36" cy="51" r="4" fill="#fff"/><circle cx="64" cy="51" r="4" fill="#fff"/>` +
      `<ellipse cx="50" cy="68" rx="6" ry="4" fill="#1f2430"/>` +
      smile(74, 7) +
      cheeks(66),
    frog:
      `<circle cx="30" cy="30" r="15" fill="#3cc46a"/><circle cx="70" cy="30" r="15" fill="#3cc46a"/>` +
      `<ellipse cx="50" cy="62" rx="42" ry="30" fill="#3cc46a"/>` +
      `<circle cx="30" cy="30" r="10" fill="#fff"/><circle cx="70" cy="30" r="10" fill="#fff"/>` +
      eye(31, 31, 6) +
      eye(69, 31, 6) +
      `<path d="M26 64 Q50 84 74 64" fill="none" stroke="#1f6b3a" stroke-width="4" stroke-linecap="round"/>` +
      cheeks(66, "#ff9aa8"),
    lion:
      `<circle cx="50" cy="52" r="44" fill="#d9731b"/>` +
      `<circle cx="24" cy="26" r="9" fill="#ffc24a"/><circle cx="76" cy="26" r="9" fill="#ffc24a"/>` +
      `<circle cx="50" cy="56" r="31" fill="#ffc24a"/>` +
      eye(39, 50) +
      eye(61, 50) +
      `<path d="M44 62 L56 62 L50 69Z" fill="#7a3b12"/>` +
      smile(72, 8),
    owl:
      `<path d="M18 20 L34 34 L18 40Z M82 20 L66 34 L82 40Z" fill="#7a4a2a"/>` +
      `<ellipse cx="50" cy="58" rx="36" ry="36" fill="#9c6337"/>` +
      `<ellipse cx="50" cy="74" rx="20" ry="18" fill="#e9c79f"/>` +
      `<circle cx="35" cy="48" r="14" fill="#fff"/><circle cx="65" cy="48" r="14" fill="#fff"/>` +
      eye(35, 49, 7) +
      eye(65, 49, 7) +
      `<path d="M44 60 L56 60 L50 72Z" fill="#ffb21f"/>`,
    bunny:
      `<ellipse cx="34" cy="22" rx="9" ry="22" fill="#e6e1f5"/><ellipse cx="66" cy="22" rx="9" ry="22" fill="#e6e1f5"/>` +
      `<ellipse cx="34" cy="24" rx="4" ry="15" fill="#ffb3c4"/><ellipse cx="66" cy="24" rx="4" ry="15" fill="#ffb3c4"/>` +
      `<circle cx="50" cy="62" r="32" fill="#e6e1f5"/>` +
      eye(39, 58) +
      eye(61, 58) +
      `<ellipse cx="50" cy="70" rx="4.5" ry="3.5" fill="#ff7f9c"/>` +
      `<rect x="45" y="75" width="10" height="8" rx="2" fill="#fff" stroke="#c9c2e3"/>` +
      cheeks(70),
  };

  // Characters children unlock with stars (see js/rewards.js).
  Object.assign(ART, {
    cat:
      `<path d="M16 14 L40 32 L18 48Z M84 14 L60 32 L82 48Z" fill="#8f8aa6"/>` +
      `<path d="M22 24 L34 33 L23 41Z M78 24 L66 33 L77 41Z" fill="#ffc6d3"/>` +
      `<ellipse cx="50" cy="60" rx="36" ry="31" fill="#a7a2bd"/>` +
      eye(38, 56) +
      eye(62, 56) +
      `<path d="M46 66 L54 66 L50 71Z" fill="#ff7f9c"/>` +
      `<path d="M50 71 Q44 77 39 73 M50 71 Q56 77 61 73" fill="none" stroke="#1f2430" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M14 62 L30 64 M14 70 L30 68 M86 62 L70 64 M86 70 L70 68" stroke="#1f2430" stroke-width="2" stroke-linecap="round"/>`,
    penguin:
      `<ellipse cx="50" cy="56" rx="38" ry="38" fill="#26304a"/>` +
      `<path d="M50 34 C32 34 24 48 24 62 C24 80 36 90 50 90 C64 90 76 80 76 62 C76 48 68 34 50 34Z" fill="#fff"/>` +
      eye(39, 54) +
      eye(61, 54) +
      `<path d="M42 64 L58 64 L50 74Z" fill="#ffa62b"/>` +
      cheeks(68),
    koala:
      `<circle cx="20" cy="36" r="17" fill="#9aa3ad"/><circle cx="80" cy="36" r="17" fill="#9aa3ad"/>` +
      `<circle cx="20" cy="36" r="9" fill="#f1d9e0"/><circle cx="80" cy="36" r="9" fill="#f1d9e0"/>` +
      `<ellipse cx="50" cy="58" rx="33" ry="31" fill="#b4bcc6"/>` +
      eye(37, 52) +
      eye(63, 52) +
      `<ellipse cx="50" cy="66" rx="8" ry="10" fill="#3a3f4b"/>` +
      smile(80, 6),
    unicorn:
      `<path d="M50 2 L57 30 L43 30Z" fill="#ffd23f" stroke="#e0a800" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M24 18 L36 36 L20 40Z M76 18 L64 36 L80 40Z" fill="#fff"/>` +
      `<ellipse cx="50" cy="60" rx="34" ry="32" fill="#fff"/>` +
      `<path d="M18 46 C14 30 28 24 36 30 C30 34 26 42 26 52Z" fill="#b388ff"/>` +
      `<path d="M82 46 C86 30 72 24 64 30 C70 34 74 42 74 52Z" fill="#ff8fc7"/>` +
      eye(39, 58) +
      eye(61, 58) +
      smile(72, 8) +
      cheeks(68),
    dino:
      `<path d="M30 20 L38 30 L26 32Z M46 12 L54 26 L40 26Z M64 16 L68 30 L56 28Z" fill="#ffb21f"/>` +
      `<ellipse cx="50" cy="58" rx="38" ry="33" fill="#5fc4a8"/>` +
      `<ellipse cx="50" cy="74" rx="24" ry="12" fill="#a6ead6"/>` +
      eye(36, 50) +
      eye(64, 50) +
      `<circle cx="44" cy="68" r="2" fill="#1f2430"/><circle cx="56" cy="68" r="2" fill="#1f2430"/>` +
      smile(76, 10),
    dragon:
      `<path d="M28 30 C22 18 26 8 34 6 C32 14 34 22 38 28Z M72 30 C78 18 74 8 66 6 C68 14 66 22 62 28Z" fill="#ffd23f"/>` +
      `<path d="M10 40 L24 34 L22 50Z M90 40 L76 34 L78 50Z" fill="#c23a5a"/>` +
      `<ellipse cx="50" cy="58" rx="34" ry="32" fill="#e8476a"/>` +
      `<ellipse cx="50" cy="72" rx="20" ry="13" fill="#ffb3c4"/>` +
      eye(37, 52) +
      eye(63, 52) +
      `<circle cx="44" cy="70" r="2.4" fill="#7a1d33"/><circle cx="56" cy="70" r="2.4" fill="#7a1d33"/>` +
      smile(78, 7),
  });

  const list = Object.keys(ART);

  // The robot opponent in solo mode; it is not offered as a character to pick.
  ART.robot =
    `<rect x="47" y="4" width="6" height="14" rx="3" fill="#8a93a8"/><circle cx="50" cy="6" r="6" fill="#ff5b4f"/>` +
    `<rect x="8" y="40" width="10" height="24" rx="5" fill="#8a93a8"/><rect x="82" y="40" width="10" height="24" rx="5" fill="#8a93a8"/>` +
    `<rect x="16" y="18" width="68" height="70" rx="18" fill="#c9d3e6"/>` +
    `<rect x="24" y="30" width="52" height="30" rx="12" fill="#1f2430"/>` +
    `<circle cx="38" cy="45" r="7" fill="#5ce1ff"/><circle cx="62" cy="45" r="7" fill="#5ce1ff"/>` +
    `<circle cx="40" cy="43" r="2.4" fill="#fff"/><circle cx="64" cy="43" r="2.4" fill="#fff"/>` +
    `<rect x="34" y="68" width="32" height="8" rx="4" fill="#8a93a8"/>` +
    `<path d="M40 68v8M46 68v8M52 68v8M58 68v8" stroke="#c9d3e6" stroke-width="2"/>`;

  function svg(id) {
    const art = ART[id] || ART.fox;
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${art}</svg>`;
  }

  root.NumberClashAvatars = { list, svg };
})(window);
