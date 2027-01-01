# Bamse Honungsjakten

**[▶ Play it here](https://mikdahlq.github.io/bamse-honungsjakten/)**

A local pass-and-play browser adaptation of the honey hunt board game for 2–4 players, built with React, TypeScript, and Vite. It runs entirely in the browser; no backend, account, or API is required.

## Included

- Setup for 2–4 players with unique names and colors
- Short, classic, and long track options
- Turn-based track construction with dice, a shuffled tile bag, and player-selected placement order
- Exact-roll requirement for the final tiles and a 5-point last-tile bonus
- Automatic green start and red end tiles with all player tokens on start
- Dice movement, character-card decks, honey and bee bonuses, extra turns, skipped turns, and position swaps
- Finish bonuses of 5, 4, 3, and 2 points
- Final score breakdowns, shared wins for ties, and same-player rematches
- Responsive layout for desktop and mobile

## Digital rules

The reference photos do not show the physical cards’ instruction text, so the included character-card effects are digital house rules. Each card states its effect before it is applied.

- Character tiles draw from the matching character deck.
- Honey tiles award their printed 1–3 points; bee tiles award 1 point.
- Card movement does not trigger another tile or card.
- A player finishes by reaching or passing the red end tile; an exact movement roll is not required.
- The player after the last-tile builder starts the race.
- Play continues until every player finishes. Highest total score wins, and tied high scores share the win.

## Commands

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

The development and preview servers listen on `127.0.0.1` only. `npm test` runs the deterministic rules suite, and `npm run build` type-checks the app and creates the production bundle in `dist/`.

## Structure

- `src/game/engine.ts` — pure, immutable game-state transitions and scoring
- `src/game/content.ts` — tiles, character decks, colors, and track options
- `src/game/engine.test.ts` — rules and edge-case tests
- `src/components/` — setup, board, dice, scoreboard, card, and results UI

## CI and GitHub Pages

`.github/workflows/ci.yml` installs dependencies, runs the rules tests, and creates a production build for every pull request and every push to `main`. After a push to `main`, or a manual workflow run on `main`, the workflow also uploads `dist/` and deploys it with GitHub Actions.

The repository’s Pages source is already set to **GitHub Actions**. Once the first `main` deployment finishes, the game will be available at [Bamse Honungsjakten on GitHub Pages](https://mikdahlq.github.io/bamse-honungsjakten/). Vite uses the `/bamse-honungsjakten/` base path so production assets resolve correctly on the project site.
