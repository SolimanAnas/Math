# Number Clash (تحدي الأرقام)

A two-player math duel for kids, played on one phone laid flat between them.
Both players get the same question, and the first right answer pushes the star towards the rival's gate. First to reach the gate,
or the higher score when time runs out, wins.

## Features

- Split screen with the top half facing the other player, true multi-touch
- Two-step setup for match rules and players, or Quick play with the current settings
- One shared setup: level (Easy, Medium, Hard, Expert) and operations (+ − × ÷)
- Both players get the same question; the first right answer wins the point
- Four answer choices, shuffled differently on each side; a wrong answer locks that player out until the next question
- Missing-number questions from Medium up
- Power-ups for three right in a row: Freeze and Double
- English and Arabic (right to left), Western or Arabic-Indic digits
- No ads, no account, works offline as an installable web app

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
manifest.webmanifest  install settings
tests/                Node tests for the question generator
```

## Checks

```bash
npm install
npm test
npm run format:check
```
