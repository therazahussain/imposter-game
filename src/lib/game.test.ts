import assert from "node:assert/strict";
import { test } from "node:test";
import { castVote, finishVote, fresh, startRound } from "./game.ts";
import { CATS } from "./words.ts";

test("every word has a similar word", () => {
  for (const c of Object.values(CATS)) for (const p of c.words) assert.equal(p.filter(Boolean).length, 2, p.join("|"));
});

test("a round clamps imposters and does not repeat words", () => {
  let s = { ...fresh(), imps: 99, cats: ["Animals"] };
  const seen = new Set<string>();
  for (let i = 0; i < CATS.Animals.words.length; i++) {
    s = startRound(s);
    assert.equal(new Set(s.round!.imps).size, 2);
    seen.add(s.round!.word);
  }
  assert.equal(seen.size, CATS.Animals.words.length);
  assert.ok(startRound(s).round);
});

test("crew score when caught, imposter scores when not", () => {
  const s = startRound(fresh());
  const imp = s.round!.imps[0];
  const other = s.players.find((p) => p.id !== imp)!.id;
  assert.deepEqual(finishVote(s, imp, null).players.map((p) => p.score), s.players.map((p) => (p.id === imp ? 0 : 1)));
  assert.deepEqual(finishVote(s, other, null).players.map((p) => p.score), s.players.map((p) => (p.id === imp ? 1 : 0)));
});

test("secret votes are tallied and ties flagged", () => {
  let s = startRound(fresh());
  for (const t of [2, 1, 1, 2]) s = castVote(s, t);
  assert.equal(s.screen, "result");
  assert.equal(s.round!.res!.tie, true);
  assert.deepEqual(s.round!.res!.counts, { 1: 2, 2: 2 });
});
