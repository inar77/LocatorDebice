// Fikcyjne dane demonstracyjne, nie numeracja przewoźnika.
// Każdy rząd ma sloty: lewe okno, lewe przejście, prawe przejście, prawe okno.
// null oznacza, że w danym slocie nie ma fotela.
export const DOORS = Object.freeze({ A: "Drzwi A", B: "Drzwi B" });
export const DEFAULT_WAGON = "7";
const layouts = [
  { id: "7", label: "Wagon 7 · układ 2+2", example: 28, rows: Array.from({ length: 10 }, (_, r) =>
    Array.from({ length: 4 }, (_, c) => 11 + r * 4 + c)) },
  { id: "8", label: "Wagon 8 · układ 1+2", example: 53, rows: Array.from({ length: 8 }, (_, r) =>
    [null, 11 + r * 10, 12 + r * 10, 13 + r * 10]) },
];
export const WAGONS = Object.freeze(Object.fromEntries(layouts.map(({ rows, ...wagon }) => [
  wagon.id, Object.freeze({ ...wagon, rows: Object.freeze(rows.map(row => Object.freeze(row))) }),
])));
export const ROWS = WAGONS[DEFAULT_WAGON].rows;
const positions = new Map(Object.values(WAGONS).map(wagon => [
  wagon.id, new Map(wagon.rows.flatMap((row, r) =>
    row.flatMap((number, c) => number === null ? [] :
      [[number, { row: r + 1, column: c, window: c === 0 || c === 3 || (c === 1 && row[0] === null) }]]))),
]));

export function readDoor(search) {
  const values = new URLSearchParams(search).getAll("door");
  return values.length === 1 && Object.hasOwn(DOORS, values[0]) ? values[0] : null;
}

export function readEntry(search) {
  const ids = new URLSearchParams(search).getAll("wagon");
  if (ids.length > 1 || (ids.length === 1 && !Object.hasOwn(WAGONS, ids[0])))
    return { wagon: null, door: null, invalid: "wagon" };
  const door = readDoor(search);
  return {
    wagon: ids[0] ?? DEFAULT_WAGON,
    door,
    invalid: !door && new URLSearchParams(search).has("door") ? "door" : null,
  };
}

export function seatPosition(value, wagon) {
  const map = positions.get(wagon);
  if (!map) return { error: "wagon" };
  const raw = String(value).trim();
  const number = Number(raw);
  if (!/^\d{2}$/.test(raw) || !map.has(number)) return { error: "seat" };
  return { number, ...map.get(number) };
}

export function findSeat(value, door, wagon = DEFAULT_WAGON) {
  if (!positions.has(wagon)) return { error: "wagon" };
  if (!Object.hasOwn(DOORS, door)) return { error: "door" };
  const seat = seatPosition(value, wagon);
  if (seat.error) return seat;
  return {
    ...seat, door,
    direction: door === "A" ? "right" : "left",
    rowsBefore: door === "A" ? seat.row - 1 : WAGONS[wagon].rows.length - seat.row,
  };
}

export function guideSentence({ number, rowsBefore, window: byWindow }) {
  const count = rowsBefore;
  const last = count % 10;
  const noun = count === 1 ? "rząd" :
    last >= 2 && last <= 4 && (count % 100 < 12 || count % 100 > 14) ? "rzędy" : "rzędów";
  const walk = count === 0 ? "To pierwszy rząd od tego wejścia." : "Przejdź " + count + " " + noun + ".";
  return walk + " Miejsce " + number + " jest " + (byWindow ? "przy oknie." : "przy przejściu.");
}

// A route starts from a complete link or an explicitly chosen entrance.
// Old door-only URLs are still useful as previews and never claim a real wagon.
export function readPassengerEntry(search) {
  const params = new URLSearchParams(search);
  const entry = readEntry(search);
  if (!entry.invalid && entry.door) {
    return { wagon: entry.wagon, door: entry.door, source: params.has("wagon") ? "qr" : "demo" };
  }
  return { wagon: null, door: null, source: "unknown", incomplete: params.has("wagon") || params.has("door") };
}

export function passengerInstruction(match, demo = false) {
  const where = match.window ? "przy oknie" : "przy przejściu";
  const seat = "Miejsce " + match.number;
  if (!match.rowsBefore) return seat + " jest w pierwszym rzędzie od tego wejścia, " + where + ".";
  const noun = match.rowsBefore === 1 ? "rząd" : match.rowsBefore < 5 ? "rzędy" : "rzędów";
  const distance = match.rowsBefore + " " + noun;
  if (demo) return "W tym przykładzie droga do fotela mija " + distance + ". " + seat + " jest " + where + ".";
  return "Idź korytarzem i miń " + distance + ". W następnym rzędzie znajdziesz miejsce " + match.number + " " + where + ".";
}
