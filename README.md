# Number Clash (تحدي الأرقام)

A two-player math duel for kids, played on one phone laid flat between them.
Both players get the same question, and the first right answer pushes the star towards the rival's gate. First to reach the gate,
or the higher score when time runs out, wins.

## Features

- Split screen with the top half facing the other player, true multi-touch
- One shared setup: level (Easy, Medium, Hard, Expert) and operations (+ − × ÷)
- Both players get the same question; the first right answer wins the point
- Solo mode against a friendly robot at the top, with three speeds (Chill, Steady, Speedy); it slows down when it gets far ahead
- Questions can be read aloud in English or Arabic for children still learning to read; tap the question to hear it again
- Head start for siblings of different ages: the stronger player waits 1, 2 or 3 seconds on each question
- Four answer choices, shuffled differently on each side; a wrong answer locks that player out until the next question
- Missing-number questions from Medium up
- Power-ups for three right in a row: Freeze and Double
- English and Arabic (right to left), Western or Arabic-Indic digits
- One-screen setup: both characters, level and operations, with language, time, power-ups and sound in a Settings sheet
- A short how-to on first launch, and Restart or Menu need a second tap so a bumped button never ends a match
- Clear feedback: points float up from the tapped answer, and the other side sees "So close!" or "Wait for the next one"
- Winner gets a crown and confetti; Rematch and Menu are icon buttons both players can read
- The phone's Back button pauses the match instead of leaving it
- No ads, no account, works offline as an installable web app, with a bilingual privacy policy in Settings (also served as `privacy.html`)

See [docs/RESEARCH.md](docs/RESEARCH.md) for the rival review and the full feature plan.

## Run it

It is a static site with no build step. Serve the folder and open it on a phone:

```bash
npx serve .
```

Opening `index.html` directly also works, without offline support.

## Project layout

```
index.html            page structure
css/style.css         styles
js/i18n.js            English and Arabic text
js/questions.js       question generator (also runs in Node)
js/avatars.js         character art (inline SVG)
js/game.js            menu, match loop, scoring and power-ups
sw.js                 offline cache
privacy.html          public privacy policy (English and Arabic)
fonts/                self-hosted Baloo Bhaijaan 2 (SIL OFL)
manifest.webmanifest  install settings
tests/                Node tests for the question generator, offline cache and voice ranking
```

Practice progress remains on the device. Invalid or array-shaped saved practice data
is treated as empty so subsequent answers can be saved normally. Valid records are preserved.

## App icons

The checked-in SVGs in `icons/` are the approved Number Clash art. The ordinary
launcher PNGs (192 and 512), 32 px favicon, opaque 180 px Apple touch icon, and
opaque 512 px maskable launcher icon are rendered from those same files. Use
`icon.svg` for the ordinary launcher and favicon, and `icon-maskable.svg` for
the Apple touch and adaptive launcher icons. After changing the assets, bump
the offline cache version in `sw.js` so existing installs pick up the new files.

## Checks

```bash
npm install
npm test
npm run format:check
```

For a layout check, try `448 + 535 = ?` on a narrow phone and rotate it.
Both players should see the full yellow box inside the white card. With
read-aloud enabled, check that the speaker stays clear of the equation in
English and Arabic. Shorter questions should return to full size.

Read-aloud uses only on-device voices for the selected language; if none works, the settings explain how to download an offline voice. The game remains playable without speech. Two-player layout swaps the top player's physical side insets to account for its 180° rotation.
