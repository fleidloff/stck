import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeSignal, type Close } from "./signal.ts";

const fixture: Close[] = JSON.parse(readFileSync(new URL("test/sp500tr-to-2026-12-04.json", import.meta.url), "utf8")).map(
  ([date, close]: [string, number]) => ({ date, close }),
);
const series = (ratios: number[]) => [
  ...Array.from({ length: 199 }, (_, i) => ({ date: `d${String(i).padStart(4, "0")}`, close: 100 })),
  ...ratios.map((r, i) => ({ date: `e${String(i).padStart(4, "0")}`, close: 100 * r })),
];

test("hand-checked signal for 2026-12-04", () => {
  const s = computeSignal(fixture);
  assert.equal(s.date, "2026-12-04");
  assert.equal(s.close.toFixed(2), "16401.07");
  assert.equal(s.sma200.toFixed(2), "16484.29");
  assert.equal(s.ratio.toFixed(4), "0.9950");
  assert.equal(s.state, "OFF");
  assert.equal(s.since, "2026-11-20");
  assert.equal(s.flipped, false);
  assert.equal(s.nextFlip.to, "ON");
});

test("inside the band keeps the state, ±1.5 % never flips", () => {
  const s = computeSignal(series([1.05, 0.985, 1.015, 0.985, 1.015, 0.99]));
  assert.equal(s.state, "ON");
  assert.equal(s.flipped, false);
});

test("a close below the OFF line flips on that day", () => {
  const s = computeSignal(series([1.05, 1.0, 0.9]));
  assert.equal(s.state, "OFF");
  assert.equal(s.flipped, true);
  assert.equal(s.nextFlip.to, "ON");
});

test("too little history fails instead of guessing", () => {
  assert.throws(() => computeSignal(fixture.slice(-199)));
});
