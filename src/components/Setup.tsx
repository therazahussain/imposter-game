"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { MAX_PLAYERS, MIN_PLAYERS, maxImps, nameOf, resetScores, startRound, type Mode, type State } from "@/lib/game";
import { sfx } from "@/lib/fx";
import { CATS } from "@/lib/words";
import { Agent } from "./art";
import { Avatar, colorOf, Scoreboard, type ScreenProps } from "./ui";

const MODES: [Mode, string, string][] = [
  ["hint", "Category hint", "Sees the category name"],
  ["similar", "Similar word", "A close but wrong word"],
  ["none", "Nothing", "Must bluff blind"],
];
const VOTES: [State["vote"], string, string][] = [
  ["secret", "Secret ballots", "Pass the phone, each votes"],
  ["group", "Group decision", "Agree out loud, tap once"],
];

export function Setup({ s, set }: ScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [dealing, setDealing] = useState(false);
  const n = s.players.length;

  useEffect(() => {
    if (!dealing) return;
    const ticks = Array.from({ length: n }, (_, i) => setTimeout(sfx.tick, 120 * i));
    const done = setTimeout(() => set(startRound(s)), 120 * n + 800);
    return () => { ticks.forEach(clearTimeout); clearTimeout(done); };
  }, [dealing]); // eslint-disable-line react-hooks/exhaustive-deps -- runs once per deal
  const max = maxImps(s);
  const imps = Math.min(s.imps, max);
  const played = s.history.length;
  const change = (patch: Partial<State>) => { sfx.tap(); set({ ...s, ...patch }); };

  return (
    <>
      {played === 0 && (
        <div className="hero">
          {[0, 1, 2].map((i) => (
            <motion.div key={i} className={`herocard c${i}`} initial={{ rotate: 0, x: 0, y: 30 }} animate={{ rotate: (i - 1) * 14, x: (i - 1) * 78, y: i === 1 ? -8 : 10 }}
              whileHover={{ y: -22 }} transition={{ type: "spring", bounce: 0.45, delay: 0.1 }}>
              <Agent n={[0, 2, 1][i]} color={["#2ce5c4", "#ff3d7f", "#ffc145"][i]} />
              <b>{i === 1 ? "?" : "Crew"}</b>
            </motion.div>
          ))}
          <p>One of you is faking it.</p>
        </div>
      )}

      {played > 0 && <Scoreboard s={s} title={`Scores after ${played} round${played > 1 ? "s" : ""}`} />}

      <section className="panel">
        <h2>Players <span className="mute">{n}</span></h2>
        <AnimatePresence initial={false}>
          {s.players.map((p, i) => (
            <motion.div key={p.id} className="player" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <Avatar s={s} id={p.id} />
              <input value={p.name} maxLength={16} aria-label={`Player ${i + 1} name`} onFocus={(e) => e.target.select()}
                onChange={(e) => set({ ...s, players: s.players.map((q) => (q.id === p.id ? { ...q, name: e.target.value } : q)) })} />
              <button className="x" disabled={n <= MIN_PLAYERS} aria-label={`Remove ${nameOf(s, p.id)}`}
                onClick={() => change({ players: s.players.filter((q) => q.id !== p.id) })}>×</button>
            </motion.div>
          ))}
        </AnimatePresence>
        {n < MAX_PLAYERS && (
          <button className="btn wide" onClick={() => change({ players: [...s.players, { id: s.nid, name: `Player ${s.nid}`, score: 0 }], nid: s.nid + 1 })}>Add player</button>
        )}
      </section>

      <section className="panel">
        <h2>Word packs <span className="mute">{s.cats.length} picked</span></h2>
        <div className="tiles">
          {Object.entries(CATS).map(([name, c]) => {
            const on = s.cats.includes(name);
            return (
              <motion.button key={name} className="tile" aria-pressed={on} whileTap={{ scale: 0.9 }} animate={{ scale: on ? [1, 1.07, 1] : 1 }}
                onClick={() => change({ cats: on ? s.cats.filter((x) => x !== name) : [...s.cats, name] })}>
                <span aria-hidden>{c.emoji}</span>{name}
              </motion.button>
            );
          })}
        </div>
        <div className="row">
          <button className="btn small" onClick={() => change({ cats: Object.keys(CATS) })}>Select all</button>
          <button className="btn small" onClick={() => change({ cats: [] })}>Clear</button>
        </div>
      </section>

      <section className="panel">
        <h2>Imposters</h2>
        <p className="mute">At most {max} with {n} players.</p>
        <div className="row stepper">
          <button className="btn" aria-label="Fewer imposters" disabled={imps <= 1} onClick={() => change({ imps: imps - 1 })}>−</button>
          <b aria-live="polite">{imps}</b>
          <button className="btn" aria-label="More imposters" disabled={imps >= max} onClick={() => change({ imps: imps + 1 })}>+</button>
        </div>
        <h3>The imposter gets</h3>
        <div className="seg">
          {MODES.map(([k, t, d]) => <button key={k} className="opt" aria-pressed={s.mode === k} onClick={() => change({ mode: k })}>{t}<small>{d}</small></button>)}
        </div>
        {s.mode === "similar" && (
          <label className="check">
            <input type="checkbox" checked={s.tell} onChange={() => change({ tell: !s.tell })} />
            Tell imposters they are the imposter
          </label>
        )}
        <h3>Voting</h3>
        <div className="seg two">
          {VOTES.map(([k, t, d]) => <button key={k} className="opt" aria-pressed={s.vote === k} onClick={() => change({ vote: k })}>{t}<small>{d}</small></button>)}
        </div>
      </section>

      {played > 0 && (
        <>
          <section className="panel">
            <h2>Round log</h2>
            {[...s.history].reverse().map((h) => (
              <p key={h.no} className="log">
                <b>{h.no}. {h.word}</b> ({h.cat})<br />
                Imposter{h.imps.length > 1 ? "s" : ""}: {h.imps.join(", ")}. Voted out: {h.elim}, {h.caught ? "caught" : "escaped"}.
              </p>
            ))}
          </section>
          <div className="row">
            <button className="btn grow" onClick={() => change({ screen: "final" })}>End game</button>
            {confirming ? (
              <>
                <button className="btn grow danger" onClick={() => { setConfirming(false); set(resetScores(s)); }}>Yes, reset scores</button>
                <button className="btn" onClick={() => setConfirming(false)}>Keep</button>
              </>
            ) : <button className="btn grow" onClick={() => setConfirming(true)}>Reset scores</button>}
          </div>
        </>
      )}

      {dealing && (
        <div className="deal" role="status">
          {s.players.map((p, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            return (
              <motion.div key={p.id} className="dealt" initial={{ x: 0, y: 0, rotate: 0, scale: 1.3 }}
                animate={{ x: Math.cos(a) * 130, y: Math.sin(a) * 210, rotate: 360, scale: 1 }} transition={{ delay: i * 0.12, duration: 0.55, ease: "easeOut" }}>
                <Agent n={i} color={colorOf(s, p.id)} />
              </motion.div>
            );
          })}
          <h2>Dealing cards</h2>
        </div>
      )}

      <div className="dock">
        <button className="btn primary" disabled={!s.cats.length} onClick={() => { sfx.stamp(); setDealing(true); }}>
          {s.cats.length ? `Deal round ${played + 1}` : "Pick a word pack"}
        </button>
      </div>
    </>
  );
}
