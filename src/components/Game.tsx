"use client";

import { motion, MotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { fresh, type State } from "@/lib/game";
import { setMuted } from "@/lib/fx";
import { Backdrop } from "./art";
import { Discuss } from "./Discuss";
import { Final } from "./Final";
import { Result } from "./Result";
import { Reveal } from "./Reveal";
import { Setup } from "./Setup";
import { Vote } from "./Vote";

const KEY = "guess-the-imposter-v1";
const SCREENS = { setup: Setup, reveal: Reveal, discuss: Discuss, vote: Vote, result: Result, final: Final };

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
    if (!saved || !Array.isArray(saved.players) || !(saved.screen in SCREENS)) return fresh();
    const s = { ...fresh(), ...saved };
    // a reload must never show a card or ballot that was left open
    if (s.round) s.round = { ...s.round, open: false, picking: false };
    else if (s.screen !== "final") s.screen = "setup";
    return s;
  } catch {
    return fresh();
  }
}

export function Game() {
  const [s, setS] = useState<State | null>(null);
  const [mute, setMute] = useState(false);

  useEffect(() => {
    setS(load()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
    try { setMute(localStorage.getItem(`${KEY}-mute`) === "1"); } catch {}
  }, []);
  useEffect(() => { setMuted(mute); }, [mute]);
  useEffect(() => {
    if (s) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s]);

  // each turn is its own view: state inside it resets and the page starts at the top
  const view = s ? `${s.screen}-${s.round?.i}-${s.round?.open}-${s.round?.vi}-${s.round?.picking}` : "";
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const Screen = s && SCREENS[s.screen];
  return (
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <main>
        <header>
          <h1>Guess the Imposter</h1>
          <button className="x" aria-label={mute ? "Turn sound on" : "Turn sound off"}
            onClick={() => { setMute(!mute); try { localStorage.setItem(`${KEY}-mute`, mute ? "0" : "1"); } catch {} }}>
            {mute ? "🔇" : "🔊"}
          </button>
        </header>
        {s && Screen && (
          <motion.div key={view} className="screen" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}>
            <Screen s={s} set={setS} />
          </motion.div>
        )}
      </main>
    </MotionConfig>
  );
}
