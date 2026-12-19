import test from "node:test";
import assert from "node:assert/strict";
import { findSeat, guideSentence, readDoor, readEntry, readPassengerEntry, passengerInstruction, seatPosition, ROWS, WAGONS } from "../docs/seat-map.mjs";
import { routePath } from "../docs/map-view.mjs";

test("link preselects only one known entrance", () => {
  assert.equal(readDoor("?door=A"), "A");
  assert.equal(readDoor("?x=1&door=B"), "B");
  for (const query of ["", "?door=", "?door=X", "?door=constructor", "?door=A&door=B"])
    assert.equal(readDoor(query), null);
});
test("the first row is relative to each entrance", () => {
  assert.deepEqual(findSeat("11", "A"), { number: 11, door: "A", row: 1, column: 0, window: true, direction: "right", rowsBefore: 0 });
  assert.equal(findSeat("50", "B").rowsBefore, 0);
  assert.equal(findSeat("50", "B").direction, "left");
});
test("all 40 seats are unique and reachable from both doors", () => {
  const seats = ROWS.flat();
  assert.equal(new Set(seats).size, 40);
  for (const value of seats) {
    const a = findSeat(String(value), "A");
    const b = findSeat(String(value), "B");
    assert.equal(a.row, b.row);
    assert.equal(a.window, b.window);
    assert.equal(a.rowsBefore + b.rowsBefore, ROWS.length - 1);
  }
  assert.equal(findSeat(" 12 ", "A").window, false);
});
test("rejects malformed, missing and out-of-range seats or doors", () => {
  for (const value of ["", 0, 10, 51, "12abc", "012", "12.0", "1e1"])
    assert.deepEqual(findSeat(value, "A"), { error: "seat" });
  for (const door of [null, "", "toString", "C"])
    assert.deepEqual(findSeat(12, door), { error: "door" });
});

test("wagon and door are selected together; legacy links still work", () => {
  assert.deepEqual(readEntry("?wagon=8&door=B"), { wagon: "8", door: "B", invalid: null });
  assert.deepEqual(readEntry("?door=A"), { wagon: "7", door: "A", invalid: null });
  assert.deepEqual(readEntry("?wagon=7&door=X"), { wagon: "7", door: null, invalid: "door" });
  for (const q of ["?wagon=99&door=B", "?wagon=7&wagon=8&door=A", "?wagon=toString&door=B"])
    assert.deepEqual(readEntry(q), { wagon: null, door: null, invalid: "wagon" });
});
test("the 1+2 layout handles sparse seat numbers and both doors", () => {
  assert.equal(findSeat("53", "B", "8").row, 5);
  assert.equal(findSeat("53", "B", "8").rowsBefore, 3);
  assert.equal(findSeat("83", "B", "8").rowsBefore, 0);
  assert.equal(findSeat("11", "A", "8").window, true);
  assert.equal(findSeat("12", "A", "8").window, false);
  assert.deepEqual(findSeat("14", "B", "8"), { error: "seat" });
  assert.deepEqual(findSeat("53", "B", "7"), { error: "seat" });
  assert.deepEqual(findSeat("53", "B", null), { error: "wagon" });
  const seats = WAGONS["8"].rows.flat().filter(n => n !== null);
  assert.equal(new Set(seats).size, 24);
  for (const n of seats)
    assert.equal(findSeat(n, "A", "8").rowsBefore + findSeat(n, "B", "8").rowsBefore, 7);
});

test("guide wording covers requested QR journey, first row and plural forms", () => {
  assert.equal(guideSentence(findSeat("53", "B", "8")), "Przejdź 3 rzędy. Miejsce 53 jest przy oknie.");
  assert.equal(guideSentence(findSeat("11", "A", "8")), "To pierwszy rząd od tego wejścia. Miejsce 11 jest przy oknie.");
  assert.equal(guideSentence(findSeat("82", "B", "8")), "To pierwszy rząd od tego wejścia. Miejsce 82 jest przy przejściu.");
  assert.match(guideSentence(findSeat("22", "A", "8")), /^Przejdź 1 rząd\./);
  assert.match(guideSentence(findSeat("63", "A", "8")), /^Przejdź 5 rzędów\./);
});

test("route starts at the selected end and turns into the exact seat", () => {
  assert.equal(routePath(findSeat("53", "B", "8"), 8), "M 160 366 V 226 H 253 V 210");
  assert.equal(routePath(findSeat("51", "A", "8"), 8), "M 160 18 V 194 H 117 V 210");
  assert.equal(routePath(findSeat("11", "A", "8"), 8), "M 160 18 V 50 H 117 V 66");
  assert.equal(routePath(findSeat("83", "B", "8"), 8), "M 160 366 V 334 H 253 V 318");
});

test("passenger mode only routes from a complete link; malformed links don't guess", () => {
  assert.deepEqual(readPassengerEntry("?wagon=8&door=B"), { wagon: "8", door: "B", source: "qr" });
  assert.deepEqual(readPassengerEntry("?door=A"), { wagon: "7", door: "A", source: "demo" });
  assert.deepEqual(readPassengerEntry(""), { wagon: null, door: null, source: "unknown", incomplete: false });
  for (const q of ["?wagon=8", "?door=X", "?wagon=&door=A", "?wagon=8&door=A&door=B",
    "?wagon=7&wagon=8&door=A", "?wagon=99&door=B"]) {
    assert.deepEqual(readPassengerEntry(q), { wagon: null, door: null, source: "unknown", incomplete: true });
  }
});
test("seat lookup does not use or invent an entrance or distance", () => {
  assert.deepEqual(seatPosition("53", "8"), { number: 53, row: 5, column: 3, window: true });
  assert.deepEqual(seatPosition("14", "8"), { error: "seat" });
  assert.deepEqual(seatPosition("53", null), { error: "wagon" });
});
test("plain guidance distinguishes passing rows, the first row and a legacy example", () => {
  assert.equal(passengerInstruction(findSeat(53, "B", "8")), "Idź korytarzem i miń 3 rzędy. W następnym rzędzie znajdziesz miejsce 53 przy oknie.");
  assert.match(passengerInstruction(findSeat(53, "A", "8")), /miń 4 rzędy/);
  assert.match(passengerInstruction(findSeat(83, "B", "8")), /w pierwszym rzędzie/);
  assert.match(passengerInstruction(findSeat(11, "A", "7"), true), /w pierwszym rzędzie/);
  assert.match(passengerInstruction(findSeat(11, "B", "7"), true), /^W tym przykładzie/);
});
