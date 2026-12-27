import { CATS } from "./words.ts";

export type Player = { id: number; name: string; score: number };
export type Mode = "hint" | "similar" | "none";
export type Round = {
  word: string; sim: string; cat: string; imps: number[]; start: number;
  i: number; open: boolean; // reveal: whose turn, and whether their card is on screen
  vi: number; picking: boolean; votes: Record<number, number>;
  gain: Record<number, number>;
  res: { elim: number; caught: boolean; counts: Record<number, number> | null; tie: boolean } | null;
};
export type HistoryItem = { no: number; word: string; cat: string; imps: string[]; elim: string; caught: boolean };
export type State = {
  screen: "setup" | "reveal" | "discuss" | "vote" | "result" | "final";
  players: Player[]; nid: number; cats: string[]; imps: number; mode: Mode; tell: boolean;
  vote: "secret" | "group"; used: string[]; history: HistoryItem[]; round: Round | null;
};

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;

export const fresh = (): State => ({
  screen: "setup",
  players: [1, 2, 3, 4].map((id) => ({ id, name: `Player ${id}`, score: 0 })),
  nid: 5, cats: ["Animals", "Food"], imps: 1, mode: "hint", tell: false, vote: "secret",
  used: [], history: [], round: null,
});

export const maxImps = (s: State) => Math.max(1, s.players.length - 2);
export const nameOf = (s: State, id: number) => s.players.find((p) => p.id === id)?.name.trim() || "Player";

const pick = <T>(a: T[], rand: () => number) => a[Math.floor(rand() * a.length)];
const shuffle = <T>(a: T[], rand: () => number) => {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export function startRound(s: State, rand: () => number = Math.random): State {
  const pool = s.cats.flatMap((c) => (CATS[c]?.words ?? []).map(([w, sim]) => ({ c, w, sim, k: `${c}:${w}` })));
  if (s.players.length < MIN_PLAYERS || !pool.length) return s;
  let used = s.used;
  let unused = pool.filter((x) => !used.includes(x.k));
  if (!unused.length) {
    used = used.filter((k) => !pool.some((x) => x.k === k));
    unused = pool;
  }
  const p = pick(unused, rand);
  const imps = Math.min(Math.max(1, s.imps), maxImps(s));
  return {
    ...s, screen: "reveal", imps, used: [...used, p.k],
    round: {
      word: p.w, sim: p.sim, cat: p.c,
      imps: shuffle(s.players.map((x) => x.id), rand).slice(0, imps),
      start: pick(s.players, rand).id,
      i: 0, open: false, vi: 0, picking: false, votes: {}, gain: {}, res: null,
    },
  };
}

export function finishVote(s: State, elim: number, counts: Record<number, number> | null, tie = false): State {
  const r = s.round!;
  const caught = r.imps.includes(elim);
  const gain: Record<number, number> = {};
  const players = s.players.map((p) => {
    const scores = r.imps.includes(p.id) !== caught; // crew score when caught, imposters when not
    if (scores) gain[p.id] = 1;
    return scores ? { ...p, score: p.score + 1 } : p;
  });
  return {
    ...s, players, screen: "result",
    round: { ...r, gain, res: { elim, caught, counts, tie } },
    history: [...s.history, {
      no: s.history.length + 1, word: r.word, cat: r.cat,
      imps: r.imps.map((id) => nameOf(s, id)), elim: nameOf(s, elim), caught,
    }],
  };
}

export function castVote(s: State, target: number, rand: () => number = Math.random): State {
  const r = s.round!;
  const votes = { ...r.votes, [s.players[r.vi].id]: target };
  if (r.vi < s.players.length - 1) return { ...s, round: { ...r, votes, vi: r.vi + 1, picking: false } };
  const counts: Record<number, number> = {};
  Object.values(votes).forEach((t) => (counts[t] = (counts[t] ?? 0) + 1));
  const top = Math.max(...Object.values(counts));
  const tied = Object.keys(counts).map(Number).filter((id) => counts[id] === top);
  return finishVote({ ...s, round: { ...r, votes } }, pick(tied, rand), counts, tied.length > 1);
}

export const resetScores = (s: State): State => ({
  ...s, players: s.players.map((p) => ({ ...p, score: 0 })), history: [], used: [], round: null,
});
