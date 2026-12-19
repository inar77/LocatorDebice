// Synthetic 2+2 layout: sequential numbers, not a carrier's seat numbering.
export const DOORS = Object.freeze({ A: "Drzwi A", B: "Drzwi B" });
export const ROWS = Object.freeze(Array.from({ length: 10 }, (_, row) =>
  Object.freeze(Array.from({ length: 4 }, (_, column) => 11 + row * 4 + column))
));
const positions = new Map(ROWS.flatMap((row, r) =>
  row.map((number, c) => [number, { row: r + 1, column: c, window: c === 0 || c === 3 }])
));

export function readDoor(search) {
  const values = new URLSearchParams(search).getAll("door");
  return values.length === 1 && Object.hasOwn(DOORS, values[0]) ? values[0] : null;
}

export function findSeat(value, door) {
  if (!Object.hasOwn(DOORS, door)) return { error: "door" };
  const raw = String(value).trim();
  const number = Number(raw);
  if (!/^\d{2}$/.test(raw) || !positions.has(number)) return { error: "seat" };
  const seat = positions.get(number);
  return {
    number, door, ...seat,
    direction: door === "A" ? "right" : "left",
    rowsBefore: door === "A" ? seat.row - 1 : ROWS.length - seat.row,
  };
}
