import { test } from "node:test";
import { strict as assert } from "node:assert";
import { addedProductMessage } from "../lib/shopping-completion";

test("adding after shopping finished warns that the item is for the next trip", () => {
  assert.equal(addedProductMessage("2026-12-31T11:51:00Z"), "הקניות כבר הסתיימו. המוצר נוסף לרשימה לקנייה הבאה.");
});

test("starting a new trip clears the warning", () => {
  assert.equal(addedProductMessage(null), "המוצר נוסף");
});