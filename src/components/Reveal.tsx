"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { nameOf, type State } from "@/lib/game";
import { sfx } from "@/lib/fx";
import { Agent } from "./art";
import { PassTo, type ScreenProps } from "./ui";

function face(s: State, pid: number) {
  const r = s.round!;
  if (!r.imps.includes(pid)) return { imp: false, word: r.word, label: "Your word" };
  if (s.mode === "similar") {
    return s.tell ? { imp: true, word: r.sim, label: "Close to the real word, but not it" } : { imp: false, word: r.sim, label: "Your word" };
  }
  if (s.mode === "hint") return { imp: true, word: r.cat, label: "The real word is in this category" };
  return { imp: true, word: "No word", label: "Blend in and listen closely" };
}

export function Reveal({ s, set }: ScreenProps) {
  const r = s.round!;
  const p = s.players[r.i];
  const step = `Card ${r.i + 1} of ${s.players.length}`;

  if (!r.open) {
    return <PassTo s={s} id={p.id} step={step} note="Make sure nobody else can see the screen." action={`I'm ${nameOf(s, p.id)}`}
      onReady={() => { sfx.tap(); set({ ...s, round: { ...r, open: true } }); }} />;
  }
  const last = r.i === s.players.length - 1;
  return (
    <div className="center">
      <p className="mute">{step}</p>
      <h2>{nameOf(s, p.id)}, check your card</h2>
      <PeekCard {...face(s, p.id)}
        nextLabel={last ? "Hide card and start talking" : `Hide card, pass to ${nameOf(s, s.players[r.i + 1].id)}`}
        onNext={() => {
          sfx.tap();
          set(last ? { ...s, screen: "discuss" } : { ...s, round: { ...r, i: r.i + 1, open: false } });
        }} />
    </div>
  );
}

/** The cover only stays up while it is held, so a card is never left face up on the table. */
function PeekCard({ word, label, imp, nextLabel, onNext }: { word: string; label: string; imp: boolean; nextLabel: string; onNext: () => void }) {
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-340, 0], [18, 0]);
  const [peeked, setPeeked] = useState(false);
  const [up, setUp] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  useMotionValueEvent(y, "change", (v) => {
    const open = v < -110;
    if (open === up) return;
    setUp(open);
    if (open) { sfx.peek(); setPeeked(true); }
  });
  const lift = (on: boolean) => { animate(y, on ? -(card.current?.offsetHeight ?? 340) * 0.85 : 0, { type: "spring", bounce: 0.2, duration: 0.45 }); };

  return (
    <>
      <motion.div ref={card} className="card" initial={{ rotate: -9, y: 60, opacity: 0 }} animate={{ rotate: 0, y: 0, opacity: 1 }} transition={{ type: "spring", bounce: 0.35 }}>
        <div className={`face ${imp ? "imp" : ""} ${up ? "seen" : ""}`} aria-live="polite">
          {imp && <div className="role" data-text="Imposter">Imposter</div>}
          <div className="word">{up ? word : ""}</div>
          <p>{up ? label : ""}</p>
        </div>
        <motion.div className="cover" style={{ y, rotateX, transformPerspective: 700 }} drag="y" dragConstraints={{ top: -340, bottom: 0 }} dragElastic={0} dragMomentum={false}
          onDragEnd={() => lift(false)}
          role="button" tabIndex={0} aria-label="Hold Space to peek at your card"
          onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) lift(true); } }}
          onKeyUp={() => lift(false)} onBlur={() => lift(false)}>
          <span className="emblem" aria-hidden><Agent n={0} color="#ffc145" /></span>
          <b className="brandmark">Top secret</b>
          <motion.span className="chev" aria-hidden animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>︿</motion.span>
          Hold and drag up to peek
        </motion.div>
      </motion.div>
      <button className="btn primary" disabled={!peeked} onClick={onNext}>{peeked ? nextLabel : "Peek at your card first"}</button>
    </>
  );
}
