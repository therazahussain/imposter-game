import { CATS } from "./words.ts";

export type Card = { word: string; cat: string; late?: boolean };

/** Degrees the screen leans from upright: + faces the ceiling, - faces the floor. */
export function elevation(beta: number, gamma: number) {
  const rad = Math.PI / 180;
  return Math.asin(Math.max(-1, Math.min(1, Math.cos(beta * rad) * Math.cos(gamma * rad)))) / rad;
}

/** One answer per nod: after firing, the phone must come back near upright before the next one. */
export function readTilt(armed: boolean, delta: number, need: number): { armed: boolean; ok?: boolean } {
  if (!armed) return { armed: Math.abs(delta) < need * 0.45 };
  return Math.abs(delta) > need ? { armed: false, ok: delta < 0 } : { armed };
}

export function deck(cats: string[], rand: () => number = Math.random): Card[] {
  const out = cats.flatMap((cat) => [...new Set(CATS[cat]?.words.flat())].map((word) => ({ word, cat })));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Round = {
  phase: "count" | "play" | "over";
  count: number; // 5..1, then 0 for "GO!"
  cards: Card[]; i: number;
  flash: boolean | null; // the answer on screen; no other answer counts while it shows
  right: Card[]; wrong: Card[];
};
export type Action = { type: "count" | "next" | "end" } | { type: "answer"; ok: boolean };

export const newRound = (cards: Card[]): Round => ({ phase: "count", count: 5, cards, i: 0, flash: null, right: [], wrong: [] });

export function play(r: Round, a: Action): Round {
  if (a.type === "count") {
    if (r.phase !== "count") return r;
    return r.count > 0 ? { ...r, count: r.count - 1 } : { ...r, phase: "play" };
  }
  if (r.phase !== "play") return r;
  const card = r.cards[r.i % r.cards.length];
  if (a.type === "answer") {
    if (r.flash !== null) return r;
    return a.ok ? { ...r, flash: true, right: [...r.right, card] } : { ...r, flash: false, wrong: [...r.wrong, card] };
  }
  if (a.type === "next") return r.flash === null ? r : { ...r, flash: null, i: r.i + 1 };
  // time is up: the word still on screen is listed, but scores nothing
  return { ...r, phase: "over", wrong: r.flash === null ? [...r.wrong, { ...card, late: true }] : r.wrong };
}

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export type Member = { id: number; name: string; turns: number };
export type Team = { name: string; score: number; turns: number; players: Member[] };
export const MIN_TEAM = 2; // one guesses, at least one acts
export const MAX_TEAM = 12;

export const freshTeams = (): Team[] => ["Team Pink", "Team Teal"].map((name, t) => ({
  name, score: 0, turns: 0,
  players: [1, 2].map((n) => ({ id: t * 2 + n, name: `Player ${t * 2 + n}`, turns: 0 })),
}));

/** Teams alternate, so uneven teams still get the same number of turns. */
export const nextTeam = (teams: Team[]) => (teams[1].turns < teams[0].turns ? 1 : 0);

/** Random, but nobody guesses again until every teammate has had a go. */
export function pickGuesser(team: Team, rand: () => number = Math.random): number {
  const least = Math.min(...team.players.map((p) => p.turns));
  const due = team.players.filter((p) => p.turns === least);
  return due[Math.floor(rand() * due.length)].id;
}

export const scoreTurn = (teams: Team[], team: number, guesser: number, points: number): Team[] => teams.map((t, i) => (i !== team ? t : {
  ...t, score: t.score + points, turns: t.turns + 1,
  players: t.players.map((p) => (p.id === guesser ? { ...p, turns: p.turns + 1 } : p)),
}));

export const resetTeams = (teams: Team[]): Team[] => teams.map((t) => ({ ...t, score: 0, turns: 0, players: t.players.map((p) => ({ ...p, turns: 0 })) }));
