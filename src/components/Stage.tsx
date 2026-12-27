"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { elevation, fmt, play, readTilt, type Round } from "@/lib/charades";
import { buzz, sfx } from "@/lib/fx";
import { CATS } from "@/lib/words";

type Props = { start: Round; secs: number; need: number; onDone: (r: Round) => void; onQuit: () => void };

/** The landscape screen held on the forehead: countdown, words, answers. */
export function Stage({ start, secs, need, onDone, onQuit }: Props) {
  const [r, dispatch] = useReducer(play, start);
  const [left, setLeft] = useState(secs);
  const [quitting, setQuitting] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const phase = useRef(r.phase);
  const card = r.cards[r.i % r.cards.length];
  const answer = useCallback((ok: boolean) => dispatch({ type: "answer", ok }), []);

  useEffect(() => { phase.current = r.phase; }, [r.phase]);

  // tilt: "upright" is however the player held the phone during the last second of the countdown
  useEffect(() => {
    let armed = false;
    let base: number | null = null;
    const held: [number, number][] = [];
    const on = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      const th = elevation(e.beta, e.gamma);
      const now = performance.now();
      if (phase.current === "count") {
        held.push([now, th]);
        while (now - held[0][0] > 1100) held.shift();
      }
      if (phase.current !== "play") return;
      base ??= Math.max(-20, Math.min(20, held.reduce((a, [, v]) => a + v, 0) / (held.length || 1)));
      const t = readTilt(armed, th - base, need);
      armed = t.armed;
      if (t.ok !== undefined) answer(t.ok);
    };
    window.addEventListener("deviceorientation", on);
    return () => window.removeEventListener("deviceorientation", on);
  }, [need, answer]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      answer(e.key === "ArrowDown");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [answer]);

  // keep the screen awake for the whole round
  useEffect(() => {
    const lock = navigator.wakeLock?.request("screen").catch(() => null);
    return () => { void lock?.then((l) => l?.release()); };
  }, []);

  useEffect(() => {
    if (r.phase !== "count") return;
    if (r.count > 0) { sfx.tick(); buzz(15); } else sfx.win();
    const t = setTimeout(() => dispatch({ type: "count" }), r.count > 0 ? 1000 : 650);
    return () => clearTimeout(t);
  }, [r.phase, r.count]);

  useEffect(() => {
    if (r.phase !== "play") return;
    const end = performance.now() + secs * 1000;
    const t = setInterval(() => {
      const ms = Math.max(0, end - performance.now());
      setLeft(Math.ceil(ms / 1000));
      if (bar.current) bar.current.style.transform = `scaleX(${ms / (secs * 1000)})`;
      if (!ms) dispatch({ type: "end" });
    }, 100);
    return () => clearInterval(t);
  }, [r.phase, secs]);

  useEffect(() => { if (r.phase === "play" && left > 0 && left <= 5) sfx.tick(); }, [left, r.phase]);

  useEffect(() => {
    if (r.flash === null || r.phase !== "play") return;
    if (r.flash) sfx.ok(); else sfx.no();
    const t = setTimeout(() => dispatch({ type: "next" }), 700);
    return () => clearTimeout(t);
  }, [r.flash, r.phase]);

  useEffect(() => {
    if (r.phase !== "over") return;
    sfx.lose();
    const t = setTimeout(() => onDone(r), 1500);
    return () => clearTimeout(t);
  }, [r.phase]); // eslint-disable-line react-hooks/exhaustive-deps -- the round is frozen once over

  useEffect(() => {
    if (!quitting) return;
    const t = setTimeout(() => setQuitting(false), 2200);
    return () => clearTimeout(t);
  }, [quitting]);

  // shrink the word until it fits
  useLayoutEffect(() => {
    const b = box.current!;
    const w = word.current!;
    const fit = () => {
      let size = Math.min(b.clientHeight * 0.55, b.clientWidth * 0.3);
      w.style.fontSize = `${size}px`;
      while (size > 14 && (w.scrollWidth > w.clientWidth + 1 || w.offsetHeight > b.clientHeight * 0.85)) {
        size *= 0.94;
        w.style.fontSize = `${size}px`;
      }
    };
    fit();
    void document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    return () => ro.disconnect();
  }, [card]);

  function swipeEnd(e: React.PointerEvent) {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    // in portrait the stage is turned 90°, so "down" on it is leftwards on the screen
    const turned = window.matchMedia("(orientation: portrait)").matches;
    const down = turned ? -dx : dy;
    if (Math.abs(down) > 48 && Math.abs(down) > 1.4 * Math.abs(turned ? dy : dx)) answer(down > 0);
  }

  const hue = (Object.keys(CATS).indexOf(card.cat) * 47 + 10) % 360;
  return (
    <div className="ch-rot">
      <div className={`ch-stage ${left <= 10 ? "low" : ""}`} style={{ ["--h" as string]: hue }}>
        <button className="ch-side no" aria-label="Skip" onClick={() => answer(false)}><span>▲</span><b>Skip</b><small>tilt up</small></button>
        <div className="ch-mid">
          <div className="ch-hud">
            <div className="ch-left">
              <button className={`ch-quit ${quitting ? "arm" : ""}`} aria-label="Quit round" onClick={() => (quitting ? onQuit() : setQuitting(true))}>{quitting ? "Quit?" : "✕"}</button>
              <span className="ch-chip">{CATS[card.cat].emoji} {card.cat}</span>
            </div>
            <div className="ch-clock">{fmt(left)}</div>
            <div className="ch-chip ch-points" aria-live="polite">✓ {r.right.length}</div>
          </div>
          <div className="ch-box" ref={box} onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={swipeEnd}>
            <div className="ch-word" key={r.i} ref={word}>{card.word}</div>
          </div>
        </div>
        <button className="ch-side ok" aria-label="Correct" onClick={() => answer(true)}><span>▼</span><b>Correct</b><small>tilt down</small></button>
        <div className="ch-bar"><i ref={bar} /></div>

        {r.phase === "count" && (
          <div className="ch-over count">
            <div className="ch-num" key={r.count}>{r.count || "GO!"}</div>
            <p>Phone on your forehead, screen facing out</p>
          </div>
        )}
        {r.phase === "play" && r.flash !== null && (
          <div className={`ch-over ${r.flash ? "ok" : "no"}`} role="status">
            <div className="ch-mark">{r.flash ? "✓" : "↑"}</div>
            <h2>{r.flash ? "Correct +1" : "Skipped"}</h2>
            <p>{card.word}</p>
          </div>
        )}
        {r.phase === "over" && (
          <div className="ch-over time" role="status"><div className="ch-mark">⏱</div><h2>Time’s up</h2></div>
        )}
      </div>
    </div>
  );
}
