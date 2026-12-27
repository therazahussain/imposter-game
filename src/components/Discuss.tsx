"use client";

import { useEffect, useState } from "react";
import { nameOf } from "@/lib/game";
import { buzz, sfx } from "@/lib/fx";
import { Avatar, colorOf, type ScreenProps } from "./ui";

const TOTAL = 180;

export function Discuss({ s, set }: ScreenProps) {
  const r = s.round!;
  const n = s.players.length;
  const startIdx = s.players.findIndex((p) => p.id === r.start);
  // spinner: whole laps plus the offset, so the last step lands on the starter
  const steps = n * 2 + startIdx;
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(TOTAL);
  const [run, setRun] = useState(false);
  const spinning = step < steps;

  useEffect(() => {
    if (!spinning) return;
    const t = setTimeout(() => { sfx.tick(); setStep(step + 1); }, 60 + 260 * (step / steps) ** 3);
    return () => clearTimeout(t);
  }, [step, steps, spinning]);

  useEffect(() => {
    if (!run || left === 0) return;
    const t = setTimeout(() => {
      if (left <= 11) sfx.tick();
      if (left === 1) { sfx.stamp(); buzz([200, 100, 200]); setRun(false); }
      setLeft(left - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [run, left]);

  const current = s.players[step % n];
  const k = r.imps.length;

  return (
    <div className="center">
      <section className="panel">
        <p className="mute">{spinning ? "Picking who starts" : `${k} imposter${k > 1 ? "s" : ""} among ${n} players`}</p>
        <div className="spinner" style={{ color: colorOf(s, current.id) }}>
          <Avatar s={s} id={current.id} />
          <h2>{nameOf(s, current.id)}{spinning ? "" : " goes first"}</h2>
        </div>
        <p className="mute">Take turns giving one clue about your word without saying it.</p>
      </section>

      <div className={`clock ${left <= 10 ? "hot" : ""}`} role="timer" aria-label={`${left} seconds left`}>
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="54" />
          <circle cx="60" cy="60" r="54" pathLength={TOTAL} strokeDasharray={TOTAL} strokeDashoffset={TOTAL - left} className="arc" />
        </svg>
        <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</b>
      </div>
      <div className="row">
        <button className="btn grow" onClick={() => { sfx.tap(); if (left === 0) setLeft(TOTAL); setRun(left === 0 || !run); }}>
          {run ? "Pause" : left === TOTAL || left === 0 ? "Start timer" : "Resume"}
        </button>
        <button className="btn" onClick={() => { setRun(false); setLeft(TOTAL); }}>Reset</button>
      </div>
      <button className="btn primary" onClick={() => { sfx.stamp(); set({ ...s, screen: "vote", round: { ...r, vi: 0, picking: false, votes: {} } }); }}>Start voting</button>
    </div>
  );
}
