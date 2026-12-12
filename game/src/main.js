// Stormlight Ledger — run state machine. A run is one night: climb the room
// map, fight with a growing deck, rest/shop/bargain between fights, and face
// the Storm Sovereign at the top. Mouse and keyboard both play the whole game.
import { STARTER_DECK, REWARD_POOL, makeCard, cardName, cardDef } from "./cards.js";
import { encounterFor, eliteFor } from "./enemies.js";
import { generateMap, reachableRooms } from "./map.js";
import { startCombat, playCard, endTurn, goldReward, shuffle } from "./combat.js";
import {
  renderTopBar, renderTitle, renderMap, renderCombat, renderReward,
  renderChoices, renderEnd, floatNumbers, cardElement, el,
} from "./render.js";
import { sfx, toggleMute, isMuted } from "./audio.js";

const stage = document.getElementById("stage");
const params = new URLSearchParams(location.search);

// Seeded RNG (mulberry32) so ?seed= runs — and screenshots — are reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
const rng = mulberry32(seed);

const RELICS = [
  { name: "Brass Key", text: "Start each fight with 6 Block.", apply: (c) => { c.playerBlock += 6; } },
  { name: "Spare Wick", text: "Draw 6 cards on turn 1.", apply: (c, r, draw) => draw(1) },
  { name: "Storm Glass", text: "+1 max Energy every fight.", apply: (c) => { c.maxEnergy += 1; c.energy += 1; } },
  { name: "Salt Charm", text: "Heal 4 HP after every fight.", after: (run) => { run.hp = Math.min(run.maxHp, run.hp + 4); } },
];

let run = null;
let combat = null;
let ui = { selected: -1, targeting: false, hint: "" };
let pendingRoom = null;

function toast(text) {
  const node = document.getElementById("toast");
  node.textContent = text;
  node.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("show"), 2400);
}

function newRun() {
  run = {
    hp: 68, maxHp: 68, gold: 40, floor: 0, roomsCleared: 0,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], map: generateMap(rng), currentRoom: null, phaseLabel: "the shore",
  };
  combat = null;
  showMap();
}

function showMap() {
  run.phaseLabel = run.currentRoom ? "choosing the road" : "the shore";
  renderTopBar(run);
  renderMap(stage, run, reachableRooms(run.map, run.currentRoom), enterRoom);
}

function enterRoom(room) {
  run.currentRoom = room.id;
  run.floor = room.row;
  pendingRoom = room;
  if (room.kind === "battle") startFight(encounterFor(room.row + 1, rng), false);
  else if (room.kind === "elite") startFight(eliteFor(room.row + 1, rng), true);
  else if (room.kind === "boss") startFight(["sovereign"], true);
  else if (room.kind === "rest") showRest();
  else if (room.kind === "shop") showShop();
  else showEvent();
}

function startFight(enemyIds, elite) {
  run.phaseLabel = pendingRoom.kind === "boss" ? "THE STORM SOVEREIGN"
    : elite ? "elite fight" : "fight";
  combat = startCombat(run, enemyIds, rng);
  for (const name of run.relics) {
    const relic = RELICS.find((r) => r.name === name);
    if (relic && relic.apply) relic.apply(combat, run, (n) => {
      for (let i = 0; i < n && combat.drawPile.length; i++) combat.hand.push(combat.drawPile.pop());
    });
  }
  combat.elite = elite;
  ui = { selected: -1, targeting: false, hint: "Click a card (or press 1–9). Read the intent banners, then end your turn with E." };
  sfx.foghorn();
  drawCombat();
}

function drawCombat() {
  renderTopBar(run);
  renderCombat(stage, run, combat, ui, {
    onCard: pickCard,
    onEnemy: pickEnemy,
    onEndTurn: finishTurn,
  });
}

function pickCard(index) {
  if (!combat || combat.over) return;
  const card = combat.hand[index];
  if (!card) return;
  const def = cardDef(card);
  if (def.cost > combat.energy) { toast("Not enough energy for that card."); return; }
  if (def.target === "enemy" && combat.enemies.filter((e) => e.hp > 0).length > 1) {
    ui.selected = index;
    ui.targeting = true;
    ui.hint = `Choose a target for ${cardName(card)} — click a glowing enemy (Esc cancels).`;
    sfx.cardPlay();
    drawCombat();
    return;
  }
  const target = combat.enemies.find((e) => e.hp > 0);
  resolveCard(index, target ? target.uid : null);
}
function pickEnemy(enemy) {
  if (!ui.targeting || ui.selected < 0) return;
  const index = ui.selected;
  ui.selected = -1;
  ui.targeting = false;
  resolveCard(index, enemy.uid);
}

function resolveCard(index, targetUid) {
  const events = playCard(run, combat, index, targetUid, rng);
  if (!events) { toast("That card cannot be played now."); drawCombat(); return; }
  sfx.cardPlay();
  if (events.some((e) => e.cls === "hurt" && e.uid !== "keeper")) sfx.hit();
  if (events.some((e) => e.text.includes("Block"))) sfx.block();
  ui.selected = -1;
  ui.targeting = false;
  ui.hint = combat.over ? "" : "Keep going, or end your turn (E). The intent banners show what comes next.";
  drawCombat();
  floatNumbers(events);
  if (combat.over) setTimeout(finishFight, 900);
}

function finishTurn() {
  if (!combat || combat.over) return;
  ui.selected = -1;
  ui.targeting = false;
  const events = endTurn(run, combat, rng);
  if (events.some((e) => e.uid === "keeper" && e.cls === "hurt")) sfx.hurt();
  sfx.turn();
  ui.hint = combat.over ? "" : `Turn ${combat.turn}. Fresh hand, full energy — read the new intents.`;
  drawCombat();
  floatNumbers(events);
  if (combat.over) setTimeout(finishFight, 1000);
}

function finishFight() {
  if (!combat.won) {
    sfx.lose();
    run.phaseLabel = "the light goes out";
    renderTopBar(run);
    renderEnd(stage, run, false, newRun);
    return;
  }
  run.roomsCleared++;
  pendingRoom.done = true;
  for (const name of run.relics) {
    const relic = RELICS.find((r) => r.name === name);
    if (relic && relic.after) relic.after(run);
  }
  if (pendingRoom.kind === "boss") {
    sfx.win();
    run.phaseLabel = "dawn";
    renderTopBar(run);
    renderEnd(stage, run, true, newRun);
    return;
  }
  sfx.coin();
  const gold = goldReward(combat, rng, combat.elite);
  run.gold += gold;
  const choices = shuffle([...REWARD_POOL], rng).slice(0, 3).map((id) => makeCard(id));
  run.phaseLabel = "salvage";
  renderTopBar(run);
  const afterReward = () => {
    if (combat.elite) offerRelic();
    else showMap();
  };
  renderReward(stage, run, choices, gold, (card) => {
    run.deck.push(card);
    toast(`${cardName(card)} added to your deck (${run.deck.length} cards).`);
    afterReward();
  }, () => { toast("You travel light."); afterReward(); });
}

function offerRelic() {
  const owned = new Set(run.relics);
  const choices = shuffle(RELICS.filter((r) => !owned.has(r.name)), rng).slice(0, 2);
  if (!choices.length) { showMap(); return; }
  run.phaseLabel = "elite salvage";
  renderTopBar(run);
  renderChoices(stage, "Elite salvage",
    "Among the wreckage, something brass and useful. Take one relic for the rest of the night.",
    choices.map((relic) => ({
      title: `✦ ${relic.name}`, text: relic.text,
      onPick: () => { run.relics.push(relic.name); toast(`Relic taken: ${relic.name}.`); showMap(); },
    })));
}

function showRest() {
  run.phaseLabel = "a quiet landing";
  renderTopBar(run);
  const heal = Math.floor(run.maxHp * 0.3);
  renderChoices(stage, "☾ A quiet landing",
    "The wind drops. The lamp burns low and steady. Rest, or tend your deck by its light?",
    [
      { title: "Rest", text: `Heal ${heal} HP (30% of max).`,
        onPick: () => { run.hp = Math.min(run.maxHp, run.hp + heal); sfx.heal(); finishRoom(); } },
      { title: "Sharpen a card", text: "Upgrade one card in your deck, permanently.",
        onPick: () => pickDeckCard("Choose a card to upgrade", (c) => !c.upgraded, (card) => {
          card.upgraded = true; toast(`${cardName(card)} — upgraded for good.`); finishRoom();
        }) },
    ]);
}

function showShop() {
  run.phaseLabel = "the tide-market";
  renderTopBar(run);
  const stock = shuffle([...REWARD_POOL], rng).slice(0, 3)
    .map((id) => ({ card: makeCard(id), price: 45 + Math.floor(rng() * 40) }));
  const screen = renderChoices(stage, "⬢ The tide-market",
    `A crab merchant clicks its claws over salvaged cards. You carry ⬢ ${run.gold} gold.`,
    [
      ...stock.map(({ card, price }) => ({
        title: cardName(card), text: "Add this card to your deck.", price,
        disabled: run.gold < price,
        onPick: () => {
          run.gold -= price; run.deck.push(card); sfx.coin();
          toast(`${cardName(card)} bought for ${price} gold.`); finishRoom();
        },
      })),
      { title: "Remove a card", text: "The merchant eats one card from your deck. A lean deck draws its best cards.", price: 60,
        disabled: run.gold < 60 || run.deck.length <= 5,
        onPick: () => pickDeckCard("Choose a card to remove", () => true, (card) => {
          run.gold -= 60;
          run.deck = run.deck.filter((c) => c.uid !== card.uid);
          toast(`${cardName(card)} removed from your deck.`); finishRoom();
        }) },
      { title: "Leave", text: "Keep your gold for a later landing.", onPick: finishRoom },
    ]);
  const row = el("div", "reward-row");
  row.style.marginTop = "6px";
  stock.forEach(({ card }) => row.appendChild(cardElement(card)));
  screen.appendChild(row);
}

const EVENTS = [
  { title: "? A message in a bottle",
    body: "Inside: a chart of currents, drawn in a careful hand. Following it costs an hour of lamp oil — or you could sell the chart at the next landing.",
    choices: (done) => [
      { title: "Follow the chart", text: "Lose 6 HP to the rocks, gain a random upgraded card.",
        onPick: () => { run.hp -= 6; const c = makeCard(REWARD_POOL[Math.floor(rng() * REWARD_POOL.length)], true); run.deck.push(c); toast(`Found ${cardName(c)} — and some bruises.`); done(); } },
      { title: "Sell the chart", text: "Gain 55 gold.", onPick: () => { run.gold += 55; sfx.coin(); done(); } },
    ] },
  { title: "? The drowned bell",
    body: "A ship's bell tolls under the waves, though no ship is near. Ringing back might calm the storm — or call something up.",
    choices: (done) => [
      { title: "Ring the harbour bell", text: "Heal 12 HP. The storm listens, and rests.",
        onPick: () => { run.hp = Math.min(run.maxHp, run.hp + 12); sfx.heal(); done(); } },
      { title: "Listen closely", text: "Gain 2 Might in every fight tonight? No — gain 70 gold from the wreck below, lose 8 HP diving.",
        onPick: () => { run.gold += 70; run.hp -= 8; sfx.coin(); done(); } },
    ] },
  { title: "? A gull with a key",
    body: "A one-eyed gull drops a brass key at your feet and stares, expectant. It clearly wants feeding. Or following.",
    choices: (done) => [
      { title: "Feed the gull", text: "Pay 30 gold in fish. It leads you to a card cache: add a random card.",
        onPick: () => { if (run.gold >= 30) { run.gold -= 30; const c = makeCard(REWARD_POOL[Math.floor(rng() * REWARD_POOL.length)]); run.deck.push(c); toast(`The gull delivers ${cardName(c)}.`); } else toast("No gold for fish. The gull leaves."); done(); } },
      { title: "Take the key", text: "Gain a relic, if the storm has left any unclaimed.",
        onPick: () => { const left = RELICS.filter((r) => !run.relics.includes(r.name)); if (left.length) { const r = left[Math.floor(rng() * left.length)]; run.relics.push(r.name); toast(`Relic taken: ${r.name}.`); } else { run.gold += 40; toast("The key opens a cash box: +40 gold."); } done(); } },
    ] },
];

function showEvent() {
  run.phaseLabel = "an omen";
  renderTopBar(run);
  const event = EVENTS[Math.floor(rng() * EVENTS.length)];
  renderChoices(stage, event.title, event.body, event.choices(() => {
    if (run.hp <= 0) { renderEnd(stage, run, false, newRun); return; }
    finishRoom();
  }));
}

function finishRoom() {
  pendingRoom.done = true;
  run.roomsCleared++;
  showMap();
}

// Deck overlay: view the deck, or pick a card from it (upgrade/remove).
function pickDeckCard(title, filter, onPick) {
  const overlay = document.getElementById("overlay");
  overlay.innerHTML = `<h2>${title}</h2>`;
  const grid = el("div", "deck-grid");
  for (const card of run.deck) {
    const ok = filter(card);
    const node = cardElement(card, { cls: ok ? "pickable" : "unplayable" });
    if (ok) node.addEventListener("click", () => { overlay.hidden = true; onPick(card); });
    grid.appendChild(node);
  }
  overlay.appendChild(grid);
  const cancel = el("button", "", "Cancel");
  cancel.style.marginTop = "18px";
  cancel.addEventListener("click", () => { overlay.hidden = true; showMap(); });
  overlay.appendChild(cancel);
  overlay.hidden = false;
}

function viewDeck() {
  const overlay = document.getElementById("overlay");
  if (!overlay.hidden) { overlay.hidden = true; return; }
  overlay.innerHTML = `<h2>Your deck — ${run.deck.length} cards</h2>`;
  const grid = el("div", "deck-grid");
  const sorted = [...run.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  for (const card of sorted) grid.appendChild(cardElement(card));
  overlay.appendChild(grid);
  const close = el("button", "", "Close (D)");
  close.style.marginTop = "18px";
  close.addEventListener("click", () => { overlay.hidden = true; });
  overlay.appendChild(close);
  overlay.hidden = false;
}

document.getElementById("btn-deck").addEventListener("click", () => { if (run) viewDeck(); });
document.getElementById("btn-restart").addEventListener("click", () => { if (run) newRun(); });
document.getElementById("btn-sound").addEventListener("click", (e) => {
  e.target.textContent = toggleMute() ? "Sound off" : "Sound on";
});

document.addEventListener("keydown", (e) => {
  if (!run) return;
  const key = e.key.toLowerCase();
  if (key === "d") { viewDeck(); return; }
  if (key === "m") { document.getElementById("btn-sound").click(); return; }
  if (!combat || combat.over) return;
  if (key === "escape") { ui.selected = -1; ui.targeting = false; drawCombat(); return; }
  if (key === "e" || key === " " || key === "enter") { e.preventDefault(); finishTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= combat.hand.length) pickCard(n - 1);
});

// ---- screenshot staging: ?shot=battle|map|reward|boss&seed=N renders a rich,
// deterministic mid-run scene of the real game for the entry screenshots.
function stageShot(kind) {
  newRun();
  run.hp = 54; run.gold = 132; run.roomsCleared = 3;
  run.deck.push(makeCard("harbour_bell"), makeCard("foghorn"), makeCard("bright_lamp"), makeCard("steady_beam", true));
  run.relics.push("Brass Key");
  if (kind === "map") {
    run.currentRoom = run.map.rows[2][0].id;
    run.map.rows[0].forEach((r) => { r.done = true; });
    run.map.rows[1][0].done = true;
    run.map.rows[2][0].done = true;
    run.floor = 2;
    showMap();
    return;
  }
  if (kind === "reward") {
    run.floor = 3;
    pendingRoom = run.map.rows[3][0];
    renderTopBar(run);
    const choices = [makeCard("harbour_bell"), makeCard("trim_wick", true), makeCard("iron_railing")];
    renderReward(stage, run, choices, 38, () => {}, () => {});
    return;
  }
  const boss = kind === "boss";
  run.floor = boss ? 8 : 4;
  pendingRoom = boss ? run.map.byId.boss : run.map.rows[4][0];
  pendingRoom.kind = boss ? "boss" : "elite";
  startFight(boss ? ["sovereign"] : ["wraith", "imp"], true);
  // A lived-in mid-fight state: turn 3, block up, statuses on both sides.
  combat.turn = 3;
  combat.playerBlock = 9;
  combat.might = 2;
  combat.enemies[0].vuln = 2;
  if (combat.enemies[1]) combat.enemies[1].weak = 1;
  combat.hand = [makeCard("harbour_bell"), makeCard("oilskin"), makeCard("gull_scatter"),
    makeCard("trim_wick"), makeCard("undertow", true)];
  combat.energy = 2;
  combat.discardPile = [makeCard("lamp_swing"), makeCard("brace"), makeCard("lamp_swing")];
  ui.hint = "Turn 3 — the Fog Wraith intends Cold Grasp for 10. Block it, weaken it, or finish it first.";
  if (boss) ui.hint = "The Storm Sovereign intends The Ninth Wave. Spend your energy well, keeper.";
  drawCombat();
}

const shot = params.get("shot");
if (shot) stageShot(shot);
else {
  run = { hp: 68, maxHp: 68, gold: 40, floor: 0, deck: [], relics: [], phaseLabel: "dusk" };
  renderTopBar(run);
  renderTitle(stage, newRun);
}
