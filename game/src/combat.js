// Turn-based combat engine: energy, hand, draw/discard/exhaust piles, block,
// Might / Vulnerable / Weak, enemy intents. Pure state transitions — the
// renderer in render.js only reads this state, main.js drives it.
import { ENEMY_TYPES } from "./enemies.js";
import { cardDef, cardFx } from "./cards.js";

export function shuffle(pile, rng) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

export function startCombat(run, enemyIds, rng) {
  const enemies = enemyIds.map((typeId, i) => {
    const type = ENEMY_TYPES[typeId];
    const hp = type.hp[0] + Math.floor(rng() * (type.hp[1] - type.hp[0] + 1))
      + Math.floor(run.floor * 1.2);
    return {
      uid: `e${i}-${typeId}`, typeId, name: type.name, hp, maxHp: hp,
      block: 0, might: 0, vuln: 0, weak: 0,
      moveIndex: Math.floor(rng() * type.moves.length),
    };
  });
  const combat = {
    enemies, turn: 1, energy: 3, maxEnergy: 3,
    drawPile: shuffle([...run.deck], rng), hand: [], discardPile: [], exhaustPile: [],
    playerBlock: 0, might: 0, weak: 0, plating: 0, regen: 0,
    log: [], over: false, won: false,
  };
  drawCards(combat, 5, rng);
  return combat;
}

export function intentOf(enemy) {
  return ENEMY_TYPES[enemy.typeId].moves[enemy.moveIndex % ENEMY_TYPES[enemy.typeId].moves.length];
}

export function intentText(enemy) {
  const move = intentOf(enemy);
  if (move.kind === "attack") {
    const perHit = Math.max(0, move.amount + enemy.might - (enemy.weak > 0 ? Math.floor((move.amount + enemy.might) / 4) : 0));
    return move.hits > 1 ? `Attack ${perHit} × ${move.hits}` : `Attack ${perHit}`;
  }
  if (move.kind === "defend") return `Defend ${move.amount}`;
  if (move.kind === "buff") return `Buff +${move.amount} Might`;
  return move.label;
}

export function drawCards(combat, count, rng) {
  for (let n = 0; n < count; n++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(combat.discardPile, rng);
      combat.discardPile = [];
      combat.log.push("Discard shuffled back into the deck.");
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

function dealDamage(target, raw) {
  let amount = raw;
  if (target.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const through = amount - blocked;
  target.hp -= through;
  return { amount, blocked, through };
}

// Play hand[index] at target enemy (or null for self/all cards).
// Returns a list of floating-number events for the renderer, or null if illegal.
export function playCard(run, combat, index, targetUid, rng) {
  const card = combat.hand[index];
  if (!card || combat.over) return null;
  const def = cardDef(card);
  if (def.cost > combat.energy) return null;
  const fx = cardFx(card);
  const events = [];
  combat.energy -= def.cost;
  combat.hand.splice(index, 1);

  const targets = def.target === "all"
    ? combat.enemies.filter((e) => e.hp > 0)
    : def.target === "enemy"
      ? combat.enemies.filter((e) => e.uid === targetUid && e.hp > 0)
      : [];
  if (def.target === "enemy" && targets.length === 0) {
    // No valid target (shouldn't happen via UI): refund and put the card back.
    combat.energy += def.cost;
    combat.hand.splice(index, 0, card);
    return null;
  }
  for (const enemy of targets) {
    if (fx.dmg) {
      let raw = fx.dmg + combat.might;
      if (combat.weak > 0) raw = Math.floor(raw * 0.75);
      const hit = dealDamage(enemy, raw);
      events.push({ uid: enemy.uid, text: `-${hit.through}`, cls: "hurt" });
      if (hit.blocked) events.push({ uid: enemy.uid, text: `blocked ${hit.blocked}`, cls: "" });
    }
    if (fx.vuln) { enemy.vuln += fx.vuln; events.push({ uid: enemy.uid, text: "Vulnerable", cls: "hurt" }); }
    if (fx.weak) { enemy.weak += fx.weak; events.push({ uid: enemy.uid, text: "Weak", cls: "" }); }
  }
  if (fx.block) { combat.playerBlock += fx.block; events.push({ uid: "keeper", text: `+${fx.block} Block`, cls: "good" }); }
  if (fx.heal) {
    const healed = Math.min(fx.heal, run.maxHp - run.hp);
    run.hp += healed;
    events.push({ uid: "keeper", text: `+${healed} HP`, cls: "good" });
  }
  if (fx.energy) combat.energy += fx.energy;
  if (fx.might) { combat.might += fx.might; events.push({ uid: "keeper", text: `+${fx.might} Might`, cls: "good" }); }
  if (fx.plating) combat.plating += fx.plating;
  if (fx.regen) combat.regen += fx.regen;
  if (fx.draw) drawCards(combat, fx.draw, rng);

  if (def.kind === "power" || fx.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  combat.enemies = combat.enemies.filter((e) => e.hp > 0 || events.some((ev) => ev.uid === e.uid));
  if (combat.enemies.every((e) => e.hp <= 0)) { combat.over = true; combat.won = true; }
  return events;
}

// End the keeper's turn: enemies act on their shown intents, then a new turn.
export function endTurn(run, combat, rng) {
  const events = [];
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  if (combat.regen > 0 && run.hp > 0) {
    const healed = Math.min(combat.regen, run.maxHp - run.hp);
    run.hp += healed;
    if (healed) events.push({ uid: "keeper", text: `+${healed} HP`, cls: "good" });
  }
  combat.enemies = combat.enemies.filter((e) => e.hp > 0);
  for (const enemy of combat.enemies) {
    const move = intentOf(enemy);
    if (move.kind === "attack") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        let raw = move.amount + enemy.might;
        if (enemy.weak > 0) raw = Math.floor(raw * 0.75);
        const blocked = Math.min(combat.playerBlock, raw);
        combat.playerBlock -= blocked;
        const through = raw - blocked;
        run.hp -= through;
        events.push({ uid: "keeper", text: through > 0 ? `-${through}` : "Blocked!", cls: through > 0 ? "hurt" : "good" });
        if (run.hp <= 0) break;
      }
    } else if (move.kind === "defend") {
      enemy.block += move.amount;
      events.push({ uid: enemy.uid, text: `+${move.amount} Block`, cls: "" });
    } else if (move.kind === "buff") {
      enemy.might += move.amount;
      events.push({ uid: enemy.uid, text: `+${move.amount} Might`, cls: "" });
    } else if (move.kind === "debuff") {
      combat.weak += move.amount;
      events.push({ uid: "keeper", text: `${move.amount} Weak`, cls: "hurt" });
    }
    enemy.moveIndex++;
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    if (run.hp <= 0) break;
  }
  if (run.hp <= 0) { combat.over = true; combat.won = false; return events; }
  combat.turn++;
  combat.energy = combat.maxEnergy;
  combat.playerBlock = combat.plating;
  if (combat.weak > 0) combat.weak--;
  drawCards(combat, 5, rng);
  return events;
}

export function goldReward(combat, rng, elite) {
  let gold = 0;
  for (const enemy of combat.enemies) {
    const range = ENEMY_TYPES[enemy.typeId].gold;
    gold += range[0] + Math.floor(rng() * (range[1] - range[0] + 1));
  }
  return elite ? gold + 25 : gold;
}
