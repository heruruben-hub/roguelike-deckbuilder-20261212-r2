// The keeper's card pool. Every card is an original lighthouse-and-storm idea:
// lamp oil, fog, gulls, ropes and harbour bells instead of swords and spells.
// kind: attack | skill | power.  target: enemy | all | self.
// Numbers live in `fx`; `text` is what the player reads, `up` is the upgraded fx.
export const CARD_POOL = {
  // ---- starting deck ----
  lamp_swing: { name: "Lamp Swing", kind: "attack", cost: 1, glyph: "✦", target: "enemy",
    fx: { dmg: 6 }, up: { dmg: 9 }, text: "Deal 6 damage.", upText: "Deal 9 damage." },
  brace: { name: "Brace the Door", kind: "skill", cost: 1, glyph: "▦", target: "self",
    fx: { block: 5 }, up: { block: 8 }, text: "Gain 5 Block.", upText: "Gain 8 Block." },
  // ---- attacks ----
  oil_flask: { name: "Oil Flask", kind: "attack", cost: 1, glyph: "◍", target: "enemy",
    fx: { dmg: 4, vuln: 2 }, up: { dmg: 6, vuln: 2 },
    text: "Deal 4 damage. Apply 2 Vulnerable.", upText: "Deal 6 damage. Apply 2 Vulnerable." },
  gull_scatter: { name: "Scatter the Gulls", kind: "attack", cost: 1, glyph: "≋", target: "all",
    fx: { dmg: 5 }, up: { dmg: 8 }, text: "Deal 5 damage to ALL enemies.", upText: "Deal 8 damage to ALL enemies." },
  harbour_bell: { name: "Harbour Bell", kind: "attack", cost: 2, glyph: "♩", target: "enemy",
    fx: { dmg: 13 }, up: { dmg: 18 }, text: "Deal 13 damage.", upText: "Deal 18 damage." },
  rope_lash: { name: "Rope Lash", kind: "attack", cost: 0, glyph: "⌇", target: "enemy",
    fx: { dmg: 3, draw: 1 }, up: { dmg: 5, draw: 1 },
    text: "Deal 3 damage. Draw 1 card.", upText: "Deal 5 damage. Draw 1 card." },
  breakwater: { name: "Breakwater Slam", kind: "attack", cost: 2, glyph: "▲", target: "enemy",
    fx: { dmg: 9, block: 7 }, up: { dmg: 12, block: 10 },
    text: "Deal 9 damage. Gain 7 Block.", upText: "Deal 12 damage. Gain 10 Block." },
  flare_shot: { name: "Flare Shot", kind: "attack", cost: 1, glyph: "✺", target: "enemy",
    fx: { dmg: 8, exhaust: true }, up: { dmg: 12, exhaust: true },
    text: "Deal 8 damage. Exhaust.", upText: "Deal 12 damage. Exhaust." },
  undertow: { name: "Undertow", kind: "attack", cost: 1, glyph: "↺", target: "enemy",
    fx: { dmg: 5, weak: 2 }, up: { dmg: 7, weak: 2 },
    text: "Deal 5 damage. Apply 2 Weak.", upText: "Deal 7 damage. Apply 2 Weak." },
  // ---- skills ----
  foghorn: { name: "Foghorn Blast", kind: "skill", cost: 1, glyph: "◎", target: "all",
    fx: { weak: 2 }, up: { weak: 3 },
    text: "Apply 2 Weak to ALL enemies.", upText: "Apply 3 Weak to ALL enemies." },
  trim_wick: { name: "Trim the Wick", kind: "skill", cost: 0, glyph: "✂", target: "self",
    fx: { energy: 1, draw: 1, exhaust: true }, up: { energy: 2, draw: 1, exhaust: true },
    text: "Gain 1 Energy. Draw 1 card. Exhaust.", upText: "Gain 2 Energy. Draw 1 card. Exhaust." },
  oilskin: { name: "Oilskin Coat", kind: "skill", cost: 1, glyph: "▤", target: "self",
    fx: { block: 9 }, up: { block: 13 }, text: "Gain 9 Block.", upText: "Gain 13 Block." },
  steady_beam: { name: "Steady the Beam", kind: "skill", cost: 1, glyph: "☼", target: "self",
    fx: { block: 4, draw: 2 }, up: { block: 6, draw: 2 },
    text: "Gain 4 Block. Draw 2 cards.", upText: "Gain 6 Block. Draw 2 cards." },
  second_wind: { name: "Second Wind", kind: "skill", cost: 1, glyph: "≪", target: "self",
    fx: { heal: 5, exhaust: true }, up: { heal: 8, exhaust: true },
    text: "Heal 5 HP. Exhaust.", upText: "Heal 8 HP. Exhaust." },
  chart_course: { name: "Chart a Course", kind: "skill", cost: 1, glyph: "✚", target: "self",
    fx: { draw: 3 }, up: { draw: 4 }, text: "Draw 3 cards.", upText: "Draw 4 cards." },
  // ---- powers (stay in play for the fight) ----
  bright_lamp: { name: "Brighter Lamp", kind: "power", cost: 1, glyph: "✹", target: "self",
    fx: { might: 2 }, up: { might: 3 },
    text: "Gain 2 Might. Attacks deal +2 damage.", upText: "Gain 3 Might. Attacks deal +3 damage." },
  iron_railing: { name: "Iron Railing", kind: "power", cost: 1, glyph: "♜", target: "self",
    fx: { plating: 3 }, up: { plating: 4 },
    text: "At the start of your turn, gain 3 Block.", upText: "At the start of your turn, gain 4 Block." },
  warm_tea: { name: "Thermos of Tea", kind: "power", cost: 1, glyph: "♨", target: "self",
    fx: { regen: 2 }, up: { regen: 3 },
    text: "At the end of your turn, heal 2 HP.", upText: "At the end of your turn, heal 3 HP." },
};

export const STARTER_DECK = [
  "lamp_swing", "lamp_swing", "lamp_swing", "lamp_swing", "lamp_swing",
  "brace", "brace", "brace", "brace", "oil_flask",
];

export const REWARD_POOL = Object.keys(CARD_POOL).filter(
  (id) => id !== "lamp_swing" && id !== "brace",
);

let nextUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, upgraded };
}
export function cardDef(card) {
  return CARD_POOL[card.id];
}
export function cardFx(card) {
  const def = CARD_POOL[card.id];
  return card.upgraded ? def.up : def.fx;
}
export function cardText(card) {
  const def = CARD_POOL[card.id];
  return card.upgraded ? def.upText : def.text;
}
export function cardName(card) {
  return CARD_POOL[card.id].name + (card.upgraded ? "+" : "");
}
