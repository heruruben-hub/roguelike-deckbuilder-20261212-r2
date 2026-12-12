// The night map: 8 rows of rooms climbing the rock, then the boss at the top.
// Each row holds 2-3 rooms; edges connect a room to the nearest rooms above,
// so every run is a fresh route choice between fights, rest, shop and events.
export const ROOM_KINDS = {
  battle: { glyph: "♞", label: "FIGHT" },
  elite: { glyph: "★", label: "ELITE" },
  rest: { glyph: "☾", label: "REST" },
  shop: { glyph: "⬢", label: "SHOP" },
  event: { glyph: "?", label: "OMEN" },
  boss: { glyph: "♛", label: "BOSS" },
};

function pickKind(row, rng) {
  if (row === 0) return "battle";
  if (row === 7) return rng() < 0.5 ? "rest" : "elite";
  const roll = rng();
  if (roll < 0.46) return "battle";
  if (roll < 0.60) return "elite";
  if (roll < 0.74) return "event";
  if (roll < 0.87) return "rest";
  return "shop";
}

export function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < 8; row++) {
    const count = row === 0 ? 2 : 2 + Math.floor(rng() * 2);
    const rooms = [];
    for (let i = 0; i < count; i++) {
      rooms.push({
        id: `r${row}-${i}`, row, col: i, kind: pickKind(row, rng),
        x: count === 1 ? 0.5 : 0.16 + (0.68 * i) / (count - 1) + (rng() - 0.5) * 0.05,
        next: [], done: false,
      });
    }
    rows.push(rooms);
  }
  // Guarantee at least one rest and one shop somewhere in the middle rows.
  const flat = rows.slice(2, 7).flat();
  if (!flat.some((r) => r.kind === "rest")) flat[Math.floor(rng() * flat.length)].kind = "rest";
  if (!flat.some((r) => r.kind === "shop")) flat[Math.floor(rng() * flat.length)].kind = "shop";
  const boss = { id: "boss", row: 8, col: 0, kind: "boss", x: 0.5, next: [], done: false };
  const all = [...rows, [boss]];
  for (let row = 0; row < all.length - 1; row++) {
    for (const room of all[row]) {
      const above = [...all[row + 1]].sort(
        (a, b) => Math.abs(a.x - room.x) - Math.abs(b.x - room.x),
      );
      room.next = above.slice(0, above.length > 1 && rng() < 0.55 ? 2 : 1).map((r) => r.id);
    }
    // No orphan rooms above: every room gets at least one path into it.
    for (const up of all[row + 1]) {
      if (!all[row].some((r) => r.next.includes(up.id))) {
        const nearest = [...all[row]].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { rows: all, byId: Object.fromEntries(all.flat().map((r) => [r.id, r])) };
}

export function reachableRooms(map, currentId) {
  if (!currentId) return map.rows[0].map((r) => r.id);
  return map.byId[currentId].next;
}
