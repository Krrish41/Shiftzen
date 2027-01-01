import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, addMonths, weekdayOf, weeksOf } from "../src/calendar.js";

test("days and months go over the end of a month and a year", () => {
  assert.equal(addDays("2027-12-31", 1), "2028-01-01");
  assert.equal(addDays("2028-03-01", -1), "2028-02-29");
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2028-01-31", 1), "2028-02-29");
  assert.equal(addMonths("2027-03-31", -1), "2027-02-28");
  assert.equal(addMonths("2027-11-15", 2), "2028-01-15");
});

test("a month starts on the right weekday and has all its days", () => {
  assert.equal(weekdayOf("2027-01-01"), 4);
  const weeks = weeksOf("2028-02-10");
  assert.deepEqual(weeks[0], [null, "2028-02-01", "2028-02-02", "2028-02-03", "2028-02-04", "2028-02-05", "2028-02-06"]);
  assert.equal(weeks.flat().filter(Boolean).length, 29);
  // February 2027 starts on a Monday and fills exactly four weeks.
  assert.equal(weeksOf("2027-02-01").length, 4);
});
