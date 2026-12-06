import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv, toCsv } from "../src/lib/csv.ts";
import { naira } from "../src/lib/format.ts";

test("csv: parses quoted commas and escaped quotes", () => {
  const raw = 'name,category,price\r\n"Rice, Parboiled 5kg","Grains ""A""",10500\nMilk,Dairy,2900';
  const rows = parseCsv(raw);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[1], ["Rice, Parboiled 5kg", 'Grains "A"', "10500"]);
  assert.deepEqual(rows[2], ["Milk", "Dairy", "2900"]);
});

test("csv: serializes headers and escapes commas/quotes", () => {
  const out = toCsv(["Name", "Note"], [['Item, 1', 'Say "Hi"']]);
  assert.equal(out, 'Name,Note\r\n"Item, 1","Say ""Hi"""');
});

test("format: naira formats currency values", () => {
  assert.equal(naira(10500).includes("10,500"), true);
});
