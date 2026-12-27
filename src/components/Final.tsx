"use client";

import { motion } from "motion/react";
import { useEffect } from "react";
import { nameOf, resetScores } from "@/lib/game";
import { celebrate, sfx } from "@/lib/fx";
import { Agent } from "./art";
import { colorOf, Scoreboard, type ScreenProps } from "./ui";

export function Final({ s, set }: ScreenProps) {
  const top = Math.max(...s.players.map((p) => p.score));
  const winners = s.players.filter((p) => p.score === top);
  const rounds = s.history.length;

  useEffect(() => {
    if (top > 0) { sfx.win(); celebrate(); }
  }, [top]);

  return (
    <div className="center">
      <section className="verdict win">
        <p>Game over after {rounds} round{rounds === 1 ? "" : "s"}</p>
        {top > 0 && <motion.div className="trophy" aria-hidden initial={{ y: -120, rotate: -20 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", bounce: 0.6 }}>🏆</motion.div>}
        {top > 0 && (
          <div className="winners">
            {winners.map((w) => <Agent key={w.id} n={s.players.indexOf(w)} color={colorOf(s, w.id)} />)}
          </div>
        )}
        <h2>{top > 0 ? `${winners.map((w) => nameOf(s, w.id)).join(" and ")} ${winners.length > 1 ? "tie" : "wins"}!` : "No points scored"}</h2>
      </section>
      <Scoreboard s={s} title="Final standings" />
      <button className="btn primary" onClick={() => set({ ...s, screen: "setup", round: null })}>Keep playing</button>
      <button className="btn wide" onClick={() => set({ ...resetScores(s), screen: "setup" })}>New game (reset scores)</button>
    </div>
  );
}
