"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { nameOf } from "@/lib/game";
import { celebrate, sfx } from "@/lib/fx";
import { Avatar, Scoreboard, type ScreenProps } from "./ui";

export function Result({ s, set }: ScreenProps) {
  const r = s.round!;
  const res = r.res!;
  const tally = s.players.filter((p) => res.counts?.[p.id]).sort((a, b) => res.counts![a.id] - res.counts![b.id]);
  // one step per vote row, then a drumroll, then the verdict
  const done = tally.length + 1;
  const [step, setStep] = useState(0);
  const shown = step >= done;

  useEffect(() => {
    if (shown) return;
    const drum = setInterval(sfx.drum, 120);
    const t = setTimeout(() => setStep(step + 1), step < tally.length ? 800 : 1700);
    return () => { clearInterval(drum); clearTimeout(t); };
  }, [step, shown, tally.length]);

  useEffect(() => {
    if (!shown) return;
    if (res.caught) { sfx.win(); celebrate(); } else sfx.lose();
  }, [shown, res.caught]);

  const k = r.imps.length;
  return (
    <div className={`center ${shown && !res.caught ? "shake" : ""}`}>
      {res.counts && (
        <section className="panel">
          <h2>{shown ? "The votes" : "Counting votes"}</h2>
          {tally.slice(0, step).map((p) => (
            <motion.div key={p.id} className="score" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
              <Avatar s={s} id={p.id} /><span className="grow">{nameOf(s, p.id)}</span><b className="pts">{res.counts![p.id]}</b>
            </motion.div>
          ))}
          {shown && res.tie && <p className="mute">It was a tie, so one was picked at random.</p>}
        </section>
      )}

      {!shown ? (
        <button className="drum" onClick={() => setStep(done)}>
          <motion.span aria-hidden animate={{ rotate: [-8, 8, -8] }} transition={{ repeat: Infinity, duration: 0.24 }}>🥁</motion.span>
          Tap to skip
        </button>
      ) : (
        <>
          <motion.section className={`verdict ${res.caught ? "win" : "lose"}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.5 }}>
            <p>{nameOf(s, res.elim)} was voted out</p>
            <h2>{res.caught ? "Imposter caught! 🎉" : "The imposter escaped 😈"}</h2>
            <p>{res.caught ? "Every crew member gets a point." : `${k > 1 ? "Each imposter gets" : "The imposter gets"} a point.`}</p>
          </motion.section>

          <div className="unmask">
            {r.imps.map((id) => (
              <motion.div key={id} className="mini" initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ delay: 0.5, duration: 0.8 }}>
                <Avatar s={s} id={id} /><b>{nameOf(s, id)}</b><span>Imposter</span>
              </motion.div>
            ))}
          </div>

          <section className="panel">
            <p>The word was <b>{r.word}</b> ({r.cat}){s.mode === "similar" && <>. The imposter had <b>{r.sim}</b></>}.</p>
          </section>
          <Scoreboard s={s} title="Scoreboard" gain={r.gain} />
          <button className="btn primary" onClick={() => { sfx.tap(); set({ ...s, screen: "setup", round: null }); }}>Next round</button>
          <button className="btn wide" onClick={() => set({ ...s, screen: "final" })}>End game</button>
        </>
      )}
    </div>
  );
}
