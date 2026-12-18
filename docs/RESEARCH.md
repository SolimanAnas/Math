# Rival review and feature plan

Checked December 2026 on the App Store and Google Play.

## Rivals

| Game                                                     | Rating          | What it does                                                                                                                            | Weak spots                                                                                                                                              |
| -------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Math Duel: 2 Player Study Quiz (Ellie's Games)           | 4.5 (239, iOS)  | Split screen on one device, separate settings per player, solo timed mode, practice mode. No ads.                                       | Free tier is addition to 10 only; everything else is a $4.99 unlock. Settings button is easy to bump and resets the score. No two-device play.          |
| Math Fight: 2 Player Math Game (Peaksel)                 | 4.5 (1.3K, iOS) | Split screen on one device, all four operations, wrong answer costs a point.                                                            | Ads, and multiplication and division sit behind a $4.99 unlock. One difficulty for both players. Parents ask for handicaps, more choices and power-ups. |
| Math Duel: 2 Player Kids Games (Makkajai)                | 4.5 (1.3K, iOS) | Grades K–5, 60+ skills, each player gets questions for their own grade, nearby play over Wi-Fi or Bluetooth, play against the computer. | Split screen only on iPad. Full version $9.99 or a $59.99 yearly plan. Earlier monster art scared some children.                                        |
| Math Game: 2 Player Math Challenge                       | 5.0 (1, iOS)    | Split screen and play against the computer, times tables and mixed sums.                                                                | Last updated 2017, almost no players.                                                                                                                   |
| Math Duel (Duel-Games, Google Play)                      | no rating yet   | Online duels against players or bots, ranks from Bronze to Grandmaster, leaderboards.                                                   | 100+ downloads, ads and a subscription, not built for two children on one phone.                                                                        |
| The game in the screenshots (Easy to Expert, chalkboard) | n/a             | One shared level and operation list, same sum mirrored for both players, three choices, score at each end, pause in the middle.         | Both children must play the same level. Three choices make guessing easy. Nothing shows the right answer after a mistake.                               |

Sources: [Math Duel: 2 Player Study Quiz](https://apps.apple.com/us/app/math-duel-two-player-split-screen-mathematical-game/id495077699), [Math Fight](https://apps.apple.com/us/app/-/id738947827), [Math Duel: 2 Player Kids Games](https://apps.apple.com/app/id1060040925), [Math Game: 2 Player Math Challenge](https://apps.apple.com/us/app/-/id1264582988), [Math Duel on Google Play](https://play.google.com/store/apps/details?id=com.mathduel.app).

## What the market keeps asking for

1. A fair match between children of different ages (separate level per player).
2. All operations free, with no ads.
3. Less guessing and more learning from mistakes.
4. Something more exciting than a score: progress you can see, power-ups.
5. Arabic, which none of the rivals offer properly.

## Feature plan

### Keep

- [x] Split screen on one phone, top half turned to face the other player
- [x] Four operations with an on/off choice for each
- [x] Four levels (Easy, Medium, Hard, Expert)
- [x] Pause button in the middle

### Fix

- [x] One shared setup and one shared question for both players; the first right answer wins the point
- [x] Each side sees the answer choices in its own order, so nobody can copy where the other one taps
- [x] Four answer choices with close wrong answers, so guessing does not pay
- [x] A wrong answer locks that player out until the next question, and the right answer is shown before moving on
- [x] Pause asks before leaving, nothing resets by accident
- [x] Every operation free, no ads, no account

### New

- [x] Tug-of-war star on both side rails: each right answer pushes it towards the rival's gate, reaching the gate wins early
- [x] Power-ups for three right in a row: Freeze (rival's buttons ice over for 3 seconds) and Double (points count twice for 6 seconds)
- [x] Missing-number questions (7 + ? = 12) from Medium up
- [x] Six original animal characters
- [x] English and Arabic with right-to-left layout, and a 123 / ١٢٣ digit choice
- [x] Match time of 1, 1.5 or 2 minutes, then the higher score wins
- [x] End screen with right, wrong, best streak and average answer time for each player
- [x] True multi-touch: both players can tap at the same moment
- [x] Works offline as an installable web app (PWA), screen stays awake during a match
- [x] Head start for siblings of different ages: the other player waits 1, 2 or 3 seconds on each question, so both still share one question
- [ ] Adaptive level that adjusts to the players during the match
- [x] Solo mode against a friendly robot with three speeds (Chill, Steady, Speedy)
- [x] Questions read aloud in English or Arabic, with tap to hear again
- [ ] Practice mode with no timer, focused on one times table
- [ ] Parent corner: progress over time, weakest facts, daily goal
- [ ] Tournament for 3 to 8 children with a bracket
- [ ] Two-phone play over the same Wi-Fi
- [ ] Choice of right-to-left equations for Arabic school style
- [ ] Fractions, decimals and money questions for older children
- [ ] Android app (Trusted Web Activity) for Google Play
