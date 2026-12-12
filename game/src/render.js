// All DOM rendering: cards with cost gems, enemies with intent banners,
// the branching room map, reward/shop/rest screens. Reads game state,
// never mutates it; clicks are wired by main.js through callbacks.
import { cardDef, cardName, cardText } from "./cards.js";
import { ENEMY_TYPES } from "./enemies.js";
import { intentOf, intentText } from "./combat.js";
import { ROOM_KINDS } from "./map.js";

export function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function cardElement(card, opts = {}) {
  const def = cardDef(card);
  const node = el("div", `card ${def.kind}${card.upgraded ? " upgraded" : ""}${opts.cls ? " " + opts.cls : ""}`);
  node.innerHTML =
    `<div class="cost">${def.cost}</div>` +
    `<div class="glyph">${def.glyph}</div>` +
    `<div class="cname">${cardName(card)}</div>` +
    `<div class="ctype">${def.kind.toUpperCase()}${def.target === "all" ? " · ALL" : ""}</div>` +
    `<div class="ctext">${cardText(card)}</div>` +
    (opts.key ? `<div class="key">${opts.key}</div>` : "");
  node.title = `${cardName(card)} — ${cardText(card)}`;
  return node;
}

export function statusChips(fighter, isKeeper) {
  const chips = [];
  if (fighter.block > 0) chips.push(`<span class="chip block">▦ Block ${fighter.block}</span>`);
  if (fighter.might > 0) chips.push(`<span class="chip might">✹ Might ${fighter.might}</span>`);
  if (fighter.vuln > 0) chips.push(`<span class="chip vuln">Vulnerable ${fighter.vuln}</span>`);
  if (fighter.weak > 0) chips.push(`<span class="chip weak">Weak ${fighter.weak}</span>`);
  if (isKeeper && fighter.plating > 0) chips.push(`<span class="chip block">♜ Railing ${fighter.plating}</span>`);
  if (isKeeper && fighter.regen > 0) chips.push(`<span class="chip regen">♨ Tea ${fighter.regen}</span>`);
  return chips.join("") || `<span class="chip" style="opacity:.55">no effects</span>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="fill" style="width:${pct}%"></div>` +
    `<div class="hptext">HP ${Math.max(0, hp)} / ${maxHp}</div></div>`;
}

export function renderTopBar(run) {
  const stats = document.getElementById("run-stats");
  stats.innerHTML =
    `<span class="stat hp">♥ Keeper HP ${Math.max(0, run.hp)} / ${run.maxHp}</span>` +
    `<span class="stat gold">⬢ ${run.gold} gold</span>` +
    `<span class="stat floor">Floor ${Math.min(run.floor + 1, 9)} of 9 — ${run.phaseLabel}</span>` +
    `<span class="stat">Relics: ${run.relics.length ? run.relics.join(", ") : "none yet"}</span>`;
  document.getElementById("deck-count").textContent = run.deck.length;
}

export function renderTitle(stage, onStart) {
  stage.innerHTML = "";
  const screen = el("div", "screen");
  screen.innerHTML =
    `<h1>STORMLIGHT<br>LEDGER</h1>` +
    `<h2>Keep the lamp lit until dawn. One night, one deck, one storm.</h2>` +
    `<p>You are the lighthouse keeper. Each night the storm climbs the rock in ` +
    `rooms of gulls, spray imps and fog wraiths. Play cards with your energy, ` +
    `read every enemy's intent before it strikes, choose your road up the map, ` +
    `and grow your deck after every fight — until the Storm Sovereign itself ` +
    `comes for the light.</p>` +
    `<div class="howto">` +
    `<div><b>✦ Cards &amp; energy</b>Draw 5 each turn, spend 3 energy. Click a card, then a target. Keys 1–9 play, E ends turn.</div>` +
    `<div><b>◎ Read intents</b>The banner over each enemy shows its next move. Block the big hits, weaken the rest.</div>` +
    `<div><b>☾ Choose the road</b>Elites pay relics, rests heal or upgrade, shops sell cards. The boss waits at the top.</div>` +
    `</div>`;
  const btn = el("button", "big-btn", "Light the lamp — start the night");
  btn.addEventListener("click", onStart);
  screen.appendChild(btn);
  stage.appendChild(screen);
}

export function renderMap(stage, run, reachable, onPick) {
  stage.innerHTML = "";
  const wrap = el("div");
  wrap.id = "map-wrap";
  wrap.innerHTML =
    `<h2>The road up the rock</h2>` +
    `<div id="map-sub">Pick a glowing room. Every road ends at the Storm Sovereign — floor 9.</div>`;
  const board = el("div");
  board.id = "map-board";
  const rows = run.map.rows;
  const yOf = (row) => 85 - row * 9.4;
  let lines = "";
  for (const room of rows.flat()) {
    for (const nextId of room.next) {
      const up = run.map.byId[nextId];
      const hot = reachable.includes(nextId) && (room.id === run.currentRoom || !run.currentRoom);
      lines += `<line x1="${room.x * 100}" y1="${yOf(room.row)}" x2="${up.x * 100}" y2="${yOf(up.row)}" ` +
        `stroke="${hot ? "#ffb340" : "rgba(160,200,240,.4)"}" stroke-width="${hot ? 0.55 : 0.3}" stroke-dasharray="1.4 1"/>`;
    }
  }
  board.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>`;
  for (const room of rows.flat()) {
    const kind = ROOM_KINDS[room.kind];
    const node = el("button",
      `map-node ${room.kind}${room.done ? " done" : ""}` +
      `${reachable.includes(room.id) ? " reachable" : ""}` +
      `${room.id === run.currentRoom ? " current" : ""}`,
      `${kind.glyph}<small>${kind.label}</small>`);
    node.style.left = `${room.x * 100}%`;
    node.style.top = `${yOf(room.row)}%`;
    node.disabled = !reachable.includes(room.id);
    node.title = `${kind.label} — floor ${room.row + 1}`;
    if (reachable.includes(room.id)) node.addEventListener("click", () => onPick(room));
    board.appendChild(node);
  }
  wrap.appendChild(board);
  stage.appendChild(wrap);
}

export function renderCombat(stage, run, combat, ui, handlers) {
  stage.innerHTML = "";
  const root = el("div");
  root.id = "combat";
  const arena = el("div");
  arena.id = "arena";

  const keeper = el("div");
  keeper.id = "keeper-zone";
  keeper.dataset.uid = "keeper";
  keeper.innerHTML =
    `<div id="lighthouse"><div class="beam"></div><div class="roof"></div>` +
    `<div class="lamp-room"></div><div class="tower"></div></div>` +
    `<div class="fighter-name">The Keeper &amp; the Lamp</div>` +
    hpBar(run.hp, run.maxHp) +
    `<div class="status-row">${statusChips(
      { block: combat.playerBlock, might: combat.might, weak: combat.weak, plating: combat.plating, regen: combat.regen }, true,
    )}</div>`;
  arena.appendChild(keeper);

  const enemyRow = el("div");
  enemyRow.id = "enemy-row";
  for (const enemy of combat.enemies) {
    const move = intentOf(enemy);
    const node = el("div", `enemy${ui.targeting ? " targetable" : ""}`);
    node.dataset.uid = enemy.uid;
    node.innerHTML =
      `<div class="intent ${move.kind === "attack" ? "" : move.kind === "defend" ? "defend" : "buff"}">` +
      `<small>INTENT · ${move.label.toUpperCase()}</small>${intentText(enemy)}</div>` +
      `<div class="body">${ENEMY_TYPES[enemy.typeId].svg}</div>` +
      `<div class="fighter-name">${enemy.name}</div>` +
      hpBar(enemy.hp, enemy.maxHp) +
      `<div class="status-row">${statusChips(enemy, false)}</div>`;
    node.addEventListener("click", () => handlers.onEnemy(enemy));
    enemyRow.appendChild(node);
  }
  arena.appendChild(enemyRow);
  root.appendChild(arena);

  const handZone = el("div");
  handZone.id = "hand-zone";
  const bar = el("div");
  bar.id = "combat-bar";
  bar.innerHTML =
    `<div id="energy"><b>${combat.energy}/${combat.maxEnergy}</b><small>ENERGY</small></div>` +
    `<div class="pile"><div class="pile-box">${combat.drawPile.length}</div>DECK</div>`;
  const hand = el("div");
  hand.id = "hand";
  combat.hand.forEach((card, i) => {
    const def = cardDef(card);
    const spread = (i - (combat.hand.length - 1) / 2) * 3.2;
    const node = cardElement(card, {
      key: String(i + 1),
      cls: `${def.cost > combat.energy ? "unplayable" : ""}${ui.selected === i ? " selected" : ""}`,
    });
    node.style.transform = `rotate(${spread}deg) translateY(${Math.abs(spread) * 2.2}px)`;
    node.addEventListener("click", () => handlers.onCard(i));
    hand.appendChild(node);
  });
  bar.appendChild(hand);
  const piles = el("div");
  piles.innerHTML =
    `<div class="pile discard"><div class="pile-box">${combat.discardPile.length}</div>DISCARD</div>` +
    `<div class="pile" style="margin-top:4px">exhausted ${combat.exhaustPile.length} · turn ${combat.turn}</div>`;
  bar.appendChild(piles);
  const endBtn = el("button", "", "End turn ⏎");
  endBtn.id = "btn-end-turn";
  endBtn.addEventListener("click", handlers.onEndTurn);
  bar.appendChild(endBtn);
  const hint = el("div", "", ui.hint);
  hint.id = "combat-hint";
  handZone.appendChild(hint);
  handZone.appendChild(bar);
  root.appendChild(handZone);
  stage.appendChild(root);
}

export function floatNumbers(events) {
  events.forEach((ev, i) => {
    const host = document.querySelector(`[data-uid="${ev.uid}"]`);
    if (!host) return;
    const node = el("div", `float-num ${ev.cls || ""}`, ev.text);
    node.style.animationDelay = `${i * 0.14}s`;
    host.appendChild(node);
    setTimeout(() => node.remove(), 1300 + i * 140);
  });
}

export function renderReward(stage, run, choices, gold, onPick, onSkip) {
  stage.innerHTML = "";
  const screen = el("div", "panel-screen");
  screen.innerHTML =
    `<h2>Room cleared — the lamp holds</h2>` +
    `<p>You salvage <b class="price-tag">⬢ ${gold} gold</b> from the wreckage. ` +
    `Add one card to your deck, or travel light and skip.</p>`;
  const row = el("div", "reward-row");
  choices.forEach((card) => {
    const node = cardElement(card);
    node.addEventListener("click", () => onPick(card));
    row.appendChild(node);
  });
  screen.appendChild(row);
  const skip = el("button", "", "Skip — keep the deck lean");
  skip.addEventListener("click", onSkip);
  screen.appendChild(skip);
  stage.appendChild(screen);
}

export function renderChoices(stage, title, body, choices) {
  stage.innerHTML = "";
  const screen = el("div", "panel-screen");
  screen.innerHTML = `<h2>${title}</h2><p>${body}</p>`;
  const row = el("div", "choice-row");
  for (const choice of choices) {
    const node = el("button", "choice",
      `<b>${choice.title}</b>${choice.text}` +
      (choice.price !== undefined ? `<div class="price-tag">⬢ ${choice.price} gold</div>` : ""));
    node.disabled = !!choice.disabled;
    node.addEventListener("click", choice.onPick);
    row.appendChild(node);
  }
  screen.appendChild(row);
  stage.appendChild(screen);
  return screen;
}

export function renderEnd(stage, run, won, onRestart) {
  stage.innerHTML = "";
  const screen = el("div", "screen");
  screen.innerHTML = won
    ? `<h1>DAWN BREAKS</h1><h2>The Storm Sovereign shatters. The lamp still burns.</h2>` +
      `<p>Ships sight the light through clearing skies. You kept the ledger of ` +
      `the night: ${run.roomsCleared} rooms cleared, ${run.deck.length} cards in ` +
      `the deck, ${Math.max(0, run.hp)} HP to spare, ${run.gold} gold unspent.</p>`
    : `<h1>THE LIGHT GOES OUT</h1><h2>The storm takes the rock on floor ${Math.min(run.floor + 1, 9)}.</h2>` +
      `<p>The ledger closes early: ${run.roomsCleared} rooms cleared, ` +
      `${run.deck.length} cards gathered. Another keeper, another night — ` +
      `the deck you build next time will be different.</p>`;
  const btn = el("button", "big-btn", "Light the lamp again — new run");
  btn.addEventListener("click", onRestart);
  screen.appendChild(btn);
  stage.appendChild(screen);
}
