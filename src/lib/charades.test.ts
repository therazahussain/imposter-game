import assert from "node:assert/strict";
import { test } from "node:test";
import { deck, elevation, freshTeams, newRound, nextTeam, pickGuesser, play, readTilt, scoreTurn, type Round } from "./charades.ts";

test("elevation: upright is 0, nod down negative, tip back positive", () => {
  assert.ok(Math.abs(elevation(90, 0)) < 0.01);
  assert.ok(elevation(120, 0) < -29);
  assert.ok(elevation(60, 0) > 29);
});

test("a held tilt answers once until the phone is upright again", () => {
  assert.deepEqual(readTilt(true, -40, 35), { armed: false, ok: true });
  assert.deepEqual(readTilt(false, -40, 35), { armed: false });
  assert.deepEqual(readTilt(false, 0, 35), { armed: true });
  assert.deepEqual(readTilt(true, 40, 35), { armed: false, ok: false });
});

test("points count once per word and time-out scores nothing", () => {
  let r: Round = newRound(deck(["Animals"]));
  for (let i = 0; i < 6; i++) r = play(r, { type: "count" });
  assert.equal(r.phase, "play");
  r = play(r, { type: "answer", ok: true });
  r = play(r, { type: "answer", ok: true }); // ignored while the result is showing
  r = play(r, { type: "next" });
  r = play(r, { type: "answer", ok: false });
  r = play(r, { type: "next" });
  r = play(r, { type: "end" });
  r = play(r, { type: "answer", ok: true });
  assert.equal(r.right.length, 1);
  assert.equal(r.wrong.length, 2);
  assert.equal(r.wrong[1].late, true);
});

test("teams alternate and everyone guesses before anyone repeats", () => {
  let teams = freshTeams();
  teams[1].players.push({ id: 9, name: "Extra", turns: 0 }); // uneven: 2 against 3
  const picked: number[][] = [[], []];
  for (let turn = 0; turn < 12; turn++) {
    const t = nextTeam(teams);
    assert.equal(t, turn % 2);
    const id = pickGuesser(teams[t]);
    picked[t].push(id);
    teams = scoreTurn(teams, t, id, 3);
  }
  assert.deepEqual(teams.map((t) => t.score), [18, 18]);
  for (let i = 0; i < 6; i += 2) assert.equal(new Set(picked[0].slice(i, i + 2)).size, 2);
  for (let i = 0; i < 6; i += 3) assert.equal(new Set(picked[1].slice(i, i + 3)).size, 3);
});
