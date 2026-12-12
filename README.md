# Stormlight Ledger

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/heruruben-hub/roguelike-deckbuilder-20261212-r2/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/heruruben-hub/roguelike-deckbuilder-20261212-r2/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder. You are the lighthouse keeper; each night the
storm climbs the rock in rooms of razor gulls, spray imps and fog wraiths.
Play cards with your energy, read every enemy's intent banner before it
strikes, choose your road up the branching room map, and grow your deck after
every fight — until the Storm Sovereign itself comes for the light on floor 9.

## How to play

- **Cards & energy** — draw 5 cards each turn, spend 3 energy. Click a card,
  then click a target if it needs one. Keys `1`–`9` play cards, `E` / `Space`
  ends the turn, `D` views your deck, `M` mutes, `Esc` cancels targeting.
- **Read intents** — the banner over each enemy shows its next move: attack
  (with exact damage), defend, buff or debuff. Block the big hits, apply Weak
  and Vulnerable, and time your exhaust cards.
- **Choose the road** — 8 floors of fights, elites (relic rewards), rests
  (heal or upgrade a card), a tide-market shop (buy / remove cards) and omen
  events, then the boss. Every run's map, draws and rewards differ.
- **Build the deck** — 18 original cards (attacks, skills, powers), upgrades,
  4 relics, gold economy. Win by reaching dawn; lose and the light goes out.

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or:

```sh
node serve.ts          # http://localhost:8080
```

Hand-in (make.fun): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes the make.fun
`dossier.json`. Screenshot scenes: `?shot=battle|map|reward|boss&seed=7`.

## Source layout

- `game/src/cards.js` — the 18-card pool, starter deck, upgrades
- `game/src/enemies.js` — storm creatures, intent patterns, SVG art
- `game/src/map.js` — branching room-map generation
- `game/src/combat.js` — energy/hand/piles/status combat engine
- `game/src/render.js` — cards, intent banners, map, reward/shop screens
- `game/src/audio.js` — synthesized WebAudio sound, nothing loaded
- `game/src/main.js` — run state machine, rooms, relics, events, keyboard

Built for make.fun — join via https://make.fun/r/kh6903y0
