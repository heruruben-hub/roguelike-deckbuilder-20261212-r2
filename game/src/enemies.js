// Storm creatures that climb the rock each night. Each has an intent pattern:
// the move it will make next is always shown above its head, so the keeper
// plans around it. Art is inline SVG drawn here — no images, no network.
export const ENEMY_TYPES = {
  gull: {
    name: "Razor Gull", hp: [16, 20], gold: [8, 14],
    moves: [
      { kind: "attack", amount: 6, label: "Peck" },
      { kind: "attack", amount: 4, hits: 2, label: "Double Peck" },
      { kind: "buff", amount: 2, label: "Screech (+2 Might)" },
    ],
    svg: `<svg width="170" height="150" viewBox="0 0 170 150">
      <path d="M20 78 Q60 30 92 62 Q128 22 158 44 Q122 62 104 84 Q128 92 118 112 Q84 96 52 108 Q66 92 20 78Z" fill="#dfe9f5"/>
      <path d="M20 78 Q60 30 92 62 Q70 88 40 96Z" fill="#a9c2dc"/>
      <circle cx="96" cy="70" r="17" fill="#f4f8ff"/>
      <path d="M110 66 L146 76 L110 84Z" fill="#ffb340"/>
      <circle cx="100" cy="66" r="4" fill="#12263f"/>
      <path d="M52 108 L44 132 M70 106 L66 132" stroke="#ffb340" stroke-width="5" stroke-linecap="round"/>
    </svg>`,
  },
  imp: {
    name: "Spray Imp", hp: [22, 28], gold: [10, 16],
    moves: [
      { kind: "attack", amount: 8, label: "Splash" },
      { kind: "defend", amount: 9, label: "Foam Shield" },
      { kind: "attack", amount: 11, label: "Wave Slap" },
    ],
    svg: `<svg width="160" height="180" viewBox="0 0 160 180">
      <path d="M80 14 Q96 52 122 74 Q148 98 140 132 Q132 168 80 168 Q28 168 20 132 Q12 98 38 74 Q64 52 80 14Z" fill="#2e9bc6"/>
      <path d="M80 34 Q92 62 112 80 Q130 98 124 126 Q118 152 80 152 Q42 152 36 126 Q30 98 48 80 Q68 62 80 34Z" fill="#57c4e8"/>
      <circle cx="62" cy="104" r="8" fill="#08304a"/><circle cx="98" cy="104" r="8" fill="#08304a"/>
      <path d="M58 132 Q80 118 102 132" stroke="#08304a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="122" r="6" fill="#bdeaff" opacity=".8"/><circle cx="118" cy="116" r="5" fill="#bdeaff" opacity=".8"/>
    </svg>`,
  },
  wraith: {
    name: "Fog Wraith", hp: [30, 38], gold: [14, 22],
    moves: [
      { kind: "debuff", amount: 2, label: "Chill (2 Weak)" },
      { kind: "attack", amount: 10, label: "Cold Grasp" },
      { kind: "attack", amount: 7, hits: 2, label: "Twin Chill" },
      { kind: "defend", amount: 12, label: "Thicken Fog" },
    ],
    svg: `<svg width="165" height="195" viewBox="0 0 165 195">
      <path d="M82 8 Q132 30 134 92 Q136 138 118 168 L104 140 L88 172 L72 140 L56 168 Q34 138 32 92 Q34 30 82 8Z" fill="#8fa8c8" opacity=".92"/>
      <path d="M82 26 Q118 44 120 92 Q121 126 108 150 L96 128 L82 154 L68 128 L56 150 Q44 126 45 92 Q47 44 82 26Z" fill="#b9cbe4"/>
      <ellipse cx="64" cy="82" rx="9" ry="14" fill="#12263f"/><ellipse cx="102" cy="82" rx="9" ry="14" fill="#12263f"/>
      <ellipse cx="83" cy="118" rx="10" ry="16" fill="#12263f"/>
    </svg>`,
  },
  crab: {
    name: "Lantern Crab", hp: [40, 48], gold: [16, 24],
    moves: [
      { kind: "defend", amount: 14, label: "Shell Up" },
      { kind: "attack", amount: 12, label: "Claw Snap" },
      { kind: "buff", amount: 3, label: "Sharpen (+3 Might)" },
      { kind: "attack", amount: 9, hits: 2, label: "Both Claws" },
    ],
    svg: `<svg width="200" height="160" viewBox="0 0 200 160">
      <path d="M30 128 L8 148 M52 136 L38 156 M148 136 L162 156 M170 128 L192 148" stroke="#c94f38" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="100" cy="104" rx="66" ry="42" fill="#e0654a"/>
      <ellipse cx="100" cy="92" rx="52" ry="30" fill="#ef8266"/>
      <circle cx="26" cy="56" r="26" fill="#e0654a"/><circle cx="174" cy="56" r="26" fill="#e0654a"/>
      <path d="M26 34 L40 12 L48 40Z M174 34 L160 12 L152 40Z" fill="#f2a18c"/>
      <path d="M82 66 L76 40 M118 66 L124 40" stroke="#c94f38" stroke-width="6" stroke-linecap="round"/>
      <circle cx="75" cy="36" r="9" fill="#fff3c4"/><circle cx="125" cy="36" r="9" fill="#fff3c4"/>
      <circle cx="75" cy="36" r="4" fill="#12263f"/><circle cx="125" cy="36" r="4" fill="#12263f"/>
    </svg>`,
  },
  sovereign: {
    name: "The Storm Sovereign", hp: [118, 118], gold: [90, 90], boss: true,
    moves: [
      { kind: "attack", amount: 14, label: "Gale Fist" },
      { kind: "debuff", amount: 2, label: "Drown the Light (2 Weak)" },
      { kind: "attack", amount: 8, hits: 3, label: "Hail Barrage" },
      { kind: "buff", amount: 3, label: "Gather the Storm (+3 Might)" },
      { kind: "attack", amount: 20, label: "The Ninth Wave" },
      { kind: "defend", amount: 18, label: "Eye of Calm" },
    ],
    svg: `<svg width="230" height="235" viewBox="0 0 230 235">
      <path d="M115 6 Q168 44 186 104 Q202 160 178 214 L156 178 L132 220 L112 182 L90 220 L70 178 L48 214 Q26 160 42 104 Q60 44 115 6Z" fill="#3c2a6e"/>
      <path d="M115 30 Q154 60 168 108 Q180 152 164 194 L146 164 L128 200 L112 166 L94 200 L78 164 L60 194 Q44 152 56 108 Q70 60 115 30Z" fill="#5a439e"/>
      <path d="M78 44 L92 14 L106 40 L118 8 L130 40 L144 14 L154 46 Q116 30 78 44Z" fill="#ffd98a"/>
      <ellipse cx="88" cy="104" rx="11" ry="17" fill="#ffe9ad"/><ellipse cx="142" cy="104" rx="11" ry="17" fill="#ffe9ad"/>
      <path d="M84 152 Q115 132 146 152 L138 172 Q115 158 92 172Z" fill="#ffe9ad"/>
      <path d="M40 120 Q10 140 22 176 M190 120 Q220 140 208 176" stroke="#5a439e" stroke-width="16" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
};

// Which packs can appear, by how deep the run is (floor 1..8, boss on 9).
export function encounterFor(floor, rng) {
  const early = [["gull"], ["imp"], ["gull", "gull"], ["imp", "gull"]];
  const mid = [["wraith"], ["imp", "imp"], ["crab"], ["wraith", "gull"], ["imp", "wraith"]];
  const late = [["crab", "gull"], ["wraith", "wraith"], ["crab", "imp"], ["wraith", "crab"]];
  const table = floor <= 2 ? early : floor <= 5 ? mid : late;
  return table[Math.floor(rng() * table.length)];
}
export function eliteFor(floor, rng) {
  const table = floor <= 4
    ? [["crab", "gull"], ["wraith", "imp"]]
    : [["crab", "wraith"], ["wraith", "wraith", "gull"]];
  return table[Math.floor(rng() * table.length)];
}
