import test from "node:test";
import assert from "node:assert/strict";
import { findSeat, readDoor, readEntry, ROWS, WAGONS } from "../docs/seat-map.mjs";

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
