import { test } from "node:test";
import assert from "node:assert/strict";
import { homeTimelineRows } from "../app/utils/pricing.js";

const copy = { fromPre: "от", fromPost: "сум", currency: "сум", month: "/мес", hour: "/час" };
const item = (service_key: string, sort_order: number, extra = {}) => ({
  service_key,
  sort_order,
  title: `Title ${service_key}`,
  price_from: 4500000,
  price_to: null,
  billing_period: "project",
  timeline: "7–14 рабочих дней",
  ...extra,
});

test("homeTimelineRows lists project packages by sort_order with timeline and from-price", () => {
  const rows = homeTimelineRows([item("corporate", 2), item("landing", 1)], copy);
  assert.deepEqual(rows, [
    { key: "landing", label: "Title landing", timeline: "7–14 рабочих дней", price: "от 4 500 000 сум" },
    { key: "corporate", label: "Title corporate", timeline: "7–14 рабочих дней", price: "от 4 500 000 сум" },
  ]);
});

test("homeTimelineRows skips monthly support, items without price or timeline, and caps the list", () => {
  const items = [
    item("support", 0, { billing_period: "month" }),
    item("noprice", 1, { price_from: null }),
    item("notimeline", 2, { timeline: "" }),
    ...["a", "b", "c", "d", "e", "f"].map((key, index) => item(key, 10 + index)),
  ];
  assert.deepEqual(homeTimelineRows(items, copy).map((row) => row.key), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(homeTimelineRows(items, copy, 2).map((row) => row.key), ["a", "b"]);
});

test("homeTimelineRows tolerates missing data and never mutates the API array", () => {
  assert.deepEqual(homeTimelineRows(undefined, copy), []);
  const items = [item("b", 2), item("a", 1)];
  homeTimelineRows(items, copy);
  assert.deepEqual(items.map((i) => i.service_key), ["b", "a"]);
});
