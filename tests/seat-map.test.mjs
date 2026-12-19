import test from "node:test";
import assert from "node:assert/strict";
import { findSeat, readDoor, ROWS } from "../docs/seat-map.mjs";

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
