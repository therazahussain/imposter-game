"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { castVote, finishVote, nameOf, type State } from "@/lib/game";
import { sfx } from "@/lib/fx";
import { Avatar, colorOf, PassTo, type ScreenProps } from "./ui";

export function Vote({ s, set }: ScreenProps) {
  const r = s.round!;
  const voter = s.players[r.vi];
  if (s.vote === "group") {
    return <Ballot s={s} title="Who gets voted out?" choices={s.players.map((p) => p.id)} action="Vote out"
      onLock={(id) => set(finishVote(s, id, null))} />;
  }
  if (!r.picking) {
    return <PassTo s={s} id={voter.id} step={`Vote ${r.vi + 1} of ${s.players.length}`} note="Your vote is secret." action={`I'm ${nameOf(s, voter.id)}`}
      onReady={() => { sfx.tap(); set({ ...s, round: { ...r, picking: true } }); }} />;
  }
  return <Ballot key={voter.id} s={s} title={`${nameOf(s, voter.id)}, who is the imposter?`} action="Lock in"
    choices={s.players.filter((p) => p.id !== voter.id).map((p) => p.id)}
    onLock={(id) => set(castVote(s, id))} />;
}

function Ballot({ s, title, choices, action, onLock }: { s: State; title: string; choices: number[]; action: string; onLock: (id: number) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  return (
    <div className="center">
      <h2>{title}</h2>
      <div className="suspects">
        {choices.map((id) => (
          <motion.button key={id} className="suspect" aria-pressed={sel === id} disabled={locked} style={{ ["--who" as string]: colorOf(s, id) }}
            whileTap={{ scale: 0.93 }} animate={{ y: sel === id ? -6 : 0, rotate: sel === id ? -2 : 0 }}
            onClick={() => { sfx.tap(); setSel(id); }}>
            <Avatar s={s} id={id} />
            {nameOf(s, id)}
            {locked && sel === id && (
              <motion.span className="stamp" initial={{ scale: 3, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -14 }}
                onAnimationComplete={() => setTimeout(() => onLock(id), 350)}>Voted</motion.span>
            )}
          </motion.button>
        ))}
      </div>
      <button className="btn primary" disabled={sel === null || locked} onClick={() => { sfx.stamp(); setLocked(true); }}>
        {sel === null ? "Choose a player" : `${action} ${nameOf(s, sel)}`}
      </button>
    </div>
  );
}
