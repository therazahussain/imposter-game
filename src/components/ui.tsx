"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { Player, State } from "@/lib/game";
import { nameOf } from "@/lib/game";
import { Agent } from "./art";

export type ScreenProps = { s: State; set: (next: State) => void };

const COLORS = ["#ff7ab0", "#2ce5c4", "#ffc145", "#8bb8ff", "#c39bff", "#ff9f68", "#7be07b", "#ff8080", "#5fd7ff", "#e8a0ff", "#d8e86a", "#ffb3c1"];
export const colorOf = (s: State, id: number) => COLORS[Math.max(0, s.players.findIndex((p) => p.id === id)) % COLORS.length];

export function Avatar({ s, id }: { s: State; id: number }) {
  return <Agent n={s.players.findIndex((p) => p.id === id)} color={colorOf(s, id)} className="av" />;
}

/** Full-screen "hand the phone over" moment, washed in the next player's colour. */
export function PassTo({ s, id, step, note, action, onReady }: { s: State; id: number; step: string; note: string; action: string; onReady: () => void }) {
  const name = nameOf(s, id);
  return (
    <div className="pass" style={{ ["--who" as string]: colorOf(s, id) }}>
      <p className="mute">{step}</p>
      <motion.div className="bigav" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.5 }}>
        <Agent n={s.players.findIndex((p) => p.id === id)} color={colorOf(s, id)} />
      </motion.div>
      <p>Pass the phone to</p>
      <h2 className="name">{name}</h2>
      <p className="mute">{note}</p>
      <button className="btn primary" onClick={onReady}>{action}</button>
    </div>
  );
}

/** Rows start in last round's order, then slide into their new places. */
export function Scoreboard({ s, title, gain }: { s: State; title: string; gain?: Record<number, number> }) {
  const [settled, setSettled] = useState(!gain);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 700);
    return () => clearTimeout(t);
  }, []);
  const score = (p: Player) => p.score - (settled ? 0 : (gain?.[p.id] ?? 0));
  const rows = [...s.players].sort((a, b) => score(b) - score(a));
  const top = Math.max(...rows.map(score));
  return (
    <section className="panel">
      <h2>{title}</h2>
      {rows.map((p) => (
        <motion.div layout key={p.id} className="score">
          <span className="rank">{top > 0 && score(p) === top ? "👑" : rows.findIndex((q) => score(q) === score(p)) + 1}</span>
          <Avatar s={s} id={p.id} />
          <span className="grow">{nameOf(s, p.id)}</span>
          {gain?.[p.id] ? <span className="gain">+{gain[p.id]}</span> : null}
          <b className="pts">{score(p)}</b>
        </motion.div>
      ))}
    </section>
  );
}
