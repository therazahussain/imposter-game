"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { MAX_TEAM, MIN_TEAM, type Team } from "@/lib/charades";
import { sfx } from "@/lib/fx";

const nameOf = (t: Team, id: number) => t.players.find((p) => p.id === id)?.name.trim() || "Player";

export function TeamSetup({ teams, set }: { teams: Team[]; set: (teams: Team[]) => void }) {
  const edit = (i: number, patch: Partial<Team>) => set(teams.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const nid = Math.max(0, ...teams.flatMap((t) => t.players.map((p) => p.id))) + 1;
  return teams.map((t, i) => (
    <section key={i} className={`panel ch-team t${i}`}>
      <input className="ch-teamname" value={t.name} maxLength={16} aria-label={`Team ${i + 1} name`} onChange={(e) => edit(i, { name: e.target.value })} />
      {t.players.map((p, k) => (
        <div key={p.id} className="player">
          <input value={p.name} maxLength={16} aria-label={`${t.name} player ${k + 1}`} onFocus={(e) => e.target.select()}
            onChange={(e) => edit(i, { players: t.players.map((q) => (q.id === p.id ? { ...q, name: e.target.value } : q)) })} />
          <button className="x" disabled={t.players.length <= MIN_TEAM} aria-label={`Remove ${nameOf(t, p.id)}`}
            onClick={() => edit(i, { players: t.players.filter((q) => q.id !== p.id) })}>×</button>
        </div>
      ))}
      {t.players.length < MAX_TEAM && (
        <button className="btn wide" onClick={() => edit(i, { players: [...t.players, { id: nid, name: `Player ${nid}`, turns: 0 }] })}>Add player</button>
      )}
    </section>
  ));
}

export function Scores({ teams }: { teams: Team[] }) {
  return (
    <div className="ch-scores">
      {teams.map((t, i) => (
        <div key={i} className={`panel ch-team t${i}`}>
          <b>{t.score}</b>
          <span>{t.name}</span>
          <small className="mute">{t.turns} turn{t.turns === 1 ? "" : "s"}</small>
        </div>
      ))}
    </div>
  );
}

/** Who guesses this turn: the names roll, then land on the pick. */
export function Turn({ team, side, guesser, start, back, label }: {
  team: Team; side: number; guesser: number; start: () => void; back: () => void; label: string;
}) {
  const [step, setStep] = useState(0);
  const landed = step >= 12;
  useEffect(() => {
    if (landed) { sfx.stamp(); return; }
    sfx.tick();
    const t = setTimeout(() => setStep(step + 1), 60 + step * 12);
    return () => clearTimeout(t);
  }, [step, landed]);

  const shown = landed ? guesser : team.players[step % team.players.length].id;
  const helpers = team.players.filter((p) => p.id !== guesser);
  return (
    <>
      <section className={`panel ch-turn ch-team t${side}`}>
        <h2>{team.name}’s turn</h2>
        <p className="mute">{landed ? "Guesses the word" : "Picking who guesses…"}</p>
        <motion.p className="ch-guesser" key={landed ? "done" : step} initial={{ scale: landed ? 0.5 : 0.9 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5 }}>
          {nameOf(team, shown)}
        </motion.p>
        {landed && (
          <>
            <p className="mute">{helpers.length > 1 ? "Act it out" : "Acts it out"}</p>
            <ul>{helpers.map((p) => <li key={p.id}>{nameOf(team, p.id)}</li>)}</ul>
          </>
        )}
      </section>
      <button className="btn primary" disabled={!landed} onClick={start}>{label}</button>
      <button className="btn wide" onClick={back}>Change settings</button>
    </>
  );
}
