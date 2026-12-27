"use client";

import { animate, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { deck, fmt, freshTeams, MIN_TEAM, newRound, nextTeam, pickGuesser, resetTeams, scoreTurn, type Card, type Round, type Team } from "@/lib/charades";
import { celebrate, sfx } from "@/lib/fx";
import { CATS } from "@/lib/words";
import { Backdrop } from "./art";
import { Header } from "./Header";
import { Stage } from "./Stage";
import { Scores, TeamSetup, Turn } from "./Teams";


const KEY = "charades-v1";
const SENS = { easy: ["Easy", "small nod", 25], normal: ["Normal", "medium nod", 35], strict: ["Strict", "big nod", 45] } as const;
const PRESETS = [30, 60, 90, 120, 180];
const fresh = () => ({ secs: 60, cats: ["Animals", "Food", "Bollywood & OTT", "Sports", "Movies & Shows"], sens: "normal" as keyof typeof SENS, best: 0, mode: "solo" as "solo" | "teams", teams: freshTeams() });
type Settings = ReturnType<typeof fresh>;
type Tilt = "wait" | "on" | "ask" | "denied" | "none";
const TILT: Record<Tilt, string> = {
  on: "Tilt sensor ready", wait: "Checking tilt sensor…", ask: "Tap to enable tilt",
  denied: "Tilt blocked. Tap to retry", none: "No tilt here. Use the buttons or swipe",
};

// iOS only hands out motion data after a tap
const askable = () => (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined);

function load(): Settings {
  const d = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {};
    return {
      secs: Number.isFinite(s.secs) ? Math.max(15, Math.min(600, s.secs)) : d.secs,
      cats: Array.isArray(s.cats) ? Object.keys(CATS).filter((c) => s.cats.includes(c)) : d.cats,
      sens: Object.hasOwn(SENS, s.sens) ? s.sens : d.sens,
      best: Number(s.best) || 0,
      mode: s.mode === "teams" ? "teams" : "solo",
      teams: Array.isArray(s.teams) && s.teams.length === 2 && s.teams.every((t: Team) => Array.isArray(t?.players) && t.players.length >= MIN_TEAM) ? s.teams : d.teams,
    };
  } catch {
    return d;
  }
}

export function Charades() {
  const [cfg, setCfg] = useState<Settings | null>(null);
  const [tilt, setTilt] = useState<Tilt>("wait");
  const [game, setGame] = useState<Round | null>(null); // a round in progress
  const [result, setResult] = useState<(Round & { newBest: boolean; secs: number }) | null>(null);
  const [turn, setTurn] = useState<{ team: number; guesser: number } | null>(null); // teams mode: who is up
  const seen = useRef(new Set<string>());

  useEffect(() => {
    setCfg(load()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
    // leaving the page keeps it alive but hidden: never come back to a half-played round
    return () => setGame(null);
  }, []);
  useEffect(() => {
    if (cfg) try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {}
  }, [cfg]);
  useEffect(() => {
    if (tilt === "on") return;
    const on = (e: DeviceOrientationEvent) => { if (e.beta != null) setTilt("on"); };
    window.addEventListener("deviceorientation", on);
    const t = tilt === "wait" ? setTimeout(() => setTilt(askable()?.requestPermission ? "ask" : "none"), 1500) : undefined;
    return () => { window.removeEventListener("deviceorientation", on); clearTimeout(t); };
  }, [tilt]);
  useEffect(() => { window.scrollTo(0, 0); }, [game, result]);

  async function enableTilt() {
    const D = askable();
    if (!D?.requestPermission) return setTilt("wait");
    try { setTilt((await D.requestPermission()) === "granted" ? "wait" : "denied"); } catch { setTilt("denied"); }
  }

  async function start() {
    if (!cfg?.cats.length) return;
    sfx.tap();
    // fullscreen and the permission prompt both need this tap, so neither may wait on the other
    document.documentElement.requestFullscreen?.()
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape"))
      .catch(() => {});
    if (tilt !== "on") await enableTilt();
    const all = deck(cfg.cats);
    let cards = all.filter((c) => !seen.current.has(c.cat + c.word));
    if (cards.length < 15) { seen.current.clear(); cards = all; }
    setResult(null);
    setGame(newRound(cards));
  }

  function leave() {
    setGame(null);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function finish(r: Round) {
    r.cards.slice(0, r.i + 1).forEach((c) => seen.current.add(c.cat + c.word));
    const newBest = r.right.length > cfg!.best;
    setCfg({
      ...cfg!,
      best: Math.max(cfg!.best, r.right.length),
      teams: turn ? scoreTurn(cfg!.teams, turn.team, turn.guesser, r.right.length) : cfg!.teams,
    });
    setTurn(null);
    setResult({ ...r, newBest, secs: cfg!.secs });
    leave();
  }

  function nextTurn() {
    sfx.tap();
    const team = nextTeam(cfg!.teams);
    setResult(null);
    setTurn({ team, guesser: pickGuesser(cfg!.teams[team]) });
    window.scrollTo(0, 0);
  }

  function settings() {
    setResult(null);
    setTurn(null);
  }

  if (cfg && game) return <Stage start={game} secs={cfg.secs} need={SENS[cfg.sens][2]} onDone={finish} onQuit={leave} />;

  return (
    <>
      <Backdrop />
      <main>
        <Header title="Charades" />
        {cfg && (
          <div className="screen">
            {result ? (
              <Results r={result} best={cfg.best} back={settings}
                again={cfg.mode === "teams" ? nextTurn : start} againLabel={cfg.mode === "teams" ? "Next team’s turn" : "Play again"}>
                {cfg.mode === "teams" && <Match teams={cfg.teams} end={() => { setCfg({ ...cfg, teams: resetTeams(cfg.teams) }); settings(); }} />}
              </Results>
            ) : turn ? (
              <Turn team={cfg.teams[turn.team]} side={turn.team} guesser={turn.guesser} start={start} back={settings} label={`Start ${fmt(cfg.secs)} round`} />
            ) : (
              <Setup cfg={cfg} set={(p) => { sfx.tap(); setCfg({ ...cfg, ...p }); }} tilt={tilt} enableTilt={enableTilt} start={cfg.mode === "teams" ? nextTurn : start} />
            )}
          </div>
        )}
      </main>
    </>
  );
}

function Setup({ cfg, set, tilt, enableTilt, start }: {
  cfg: Settings; set: (p: Partial<Settings>) => void; tilt: Tilt; enableTilt: () => void; start: () => void;
}) {
  const n = cfg.cats.length;
  return (
    <>
      <div className="ch-hero">
        <div className="nod" aria-hidden>TIGER</div>
        <p><b className="ch-ok">▼ Tilt down</b> scores a point<br /><b className="ch-no">▲ Tilt up</b> skips</p>
      </div>

      <div className="seg two">
        <button className="opt" aria-pressed={cfg.mode === "solo"} onClick={() => set({ mode: "solo" })}>Free play<small>One round at a time</small></button>
        <button className="opt" aria-pressed={cfg.mode === "teams"} onClick={() => set({ mode: "teams" })}>Team vs team<small>Random guesser each turn</small></button>
      </div>

      {cfg.mode === "teams" && (
        <>
          {cfg.teams.some((t) => t.turns > 0) && (
            <>
              <Scores teams={cfg.teams} />
              <button className="btn small" onClick={() => set({ teams: resetTeams(cfg.teams) })}>Reset match scores</button>
            </>
          )}
          <TeamSetup teams={cfg.teams} set={(teams) => set({ teams })} />
        </>
      )}

      <section className="panel">
        <h2>Round time</h2>
        <div className="row stepper">
          <button className="btn" aria-label="15 seconds less" disabled={cfg.secs <= 15} onClick={() => set({ secs: cfg.secs - 15 })}>−</button>
          <b className="ch-time" aria-live="polite">{fmt(cfg.secs)}</b>
          <button className="btn" aria-label="15 seconds more" disabled={cfg.secs >= 600} onClick={() => set({ secs: cfg.secs + 15 })}>+</button>
        </div>
        <div className="ch-presets">
          {PRESETS.map((p) => <button key={p} className="opt" aria-pressed={cfg.secs === p} onClick={() => set({ secs: p })}>{fmt(p)}</button>)}
        </div>
      </section>

      <section className="panel">
        <h2>Categories <span className="mute">{n} picked</span></h2>
        <div className="tiles">
          {Object.entries(CATS).map(([name, c]) => {
            const on = cfg.cats.includes(name);
            return (
              <motion.button key={name} className="tile" aria-pressed={on} whileTap={{ scale: 0.9 }}
                onClick={() => set({ cats: on ? cfg.cats.filter((x) => x !== name) : [...cfg.cats, name] })}>
                <span aria-hidden>{c.emoji}</span>{name}
              </motion.button>
            );
          })}
        </div>
        <div className="row">
          <button className="btn small" onClick={() => set({ cats: Object.keys(CATS) })}>Select all</button>
          <button className="btn small" onClick={() => set({ cats: [] })}>Clear</button>
        </div>
      </section>

      <section className="panel">
        <h2>Tilt sensitivity</h2>
        <div className="seg">
          {(Object.keys(SENS) as (keyof typeof SENS)[]).map((k) => (
            <button key={k} className="opt" aria-pressed={cfg.sens === k} onClick={() => set({ sens: k })}>{SENS[k][0]}<small>{SENS[k][1]}</small></button>
          ))}
        </div>
      </section>

      <div className="dock ch-dock">
        <button className={`ch-pill ${tilt}`} disabled={tilt === "on"} onClick={enableTilt}>{TILT[tilt]}</button>
        <button className="btn primary" disabled={!n} onClick={start}>{!n ? "Pick a category" : cfg.mode === "teams" ? "Pick who guesses" : `Start ${fmt(cfg.secs)} round`}</button>
      </div>
    </>
  );
}

function Words({ title, cards, mark, tone }: { title: string; cards: Card[]; mark: string; tone: string }) {
  return (
    <section className={`panel ch-list ${tone}`}>
      <h2>{title} <span className="mute">{cards.length}</span></h2>
      {!cards.length && <p className="mute">None this round.</p>}
      {cards.map((c, i) => (
        <motion.p key={i} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: Math.min(i * 0.07, 1) }}>
          <span aria-hidden>{CATS[c.cat].emoji}</span><span className="grow">{c.word}</span>
          {c.late && <small>time ran out</small>}<b>{mark}</b>
        </motion.p>
      ))}
    </section>
  );
}

function Match({ teams, end }: { teams: Team[]; end: () => void }) {
  const [a, b] = teams;
  const even = a.turns === b.turns;
  const [over, setOver] = useState(false);
  const gap = Math.abs(a.score - b.score);
  const lead = a.score > b.score ? a : b;
  return (
    <>
      <h2 className="ch-verdict">
        {!gap ? (over ? "It’s a draw" : "Level") : `${lead.name} ${over ? "wins" : "leads"} by ${gap}`}
      </h2>
      <Scores teams={teams} />
      {over ? <button className="btn wide" onClick={end}>New match</button>
        : even ? <button className="btn wide" onClick={() => { setOver(true); sfx.win(); celebrate(); }}>End match</button>
          : <p className="mute ch-verdict">{(a.turns < b.turns ? a : b).name} still has a turn before the match can end.</p>}
    </>
  );
}

function Results({ r, best, again, againLabel, back, children }: {
  r: Round & { newBest: boolean; secs: number }; best: number; again: () => void; againLabel: string; back: () => void; children: React.ReactNode;
}) {
  const pts = r.right.length;
  const total = pts + r.wrong.length;
  const num = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (r.newBest) { sfx.win(); celebrate(); }
    const a = animate(0, pts, { duration: 0.8, onUpdate: (v) => { if (num.current) num.current.textContent = String(Math.round(v)); } });
    return () => a.stop();
  }, [pts, r.newBest]);

  return (
    <>
      <section className="panel ch-score">
        {r.newBest && <span className="gain">New best</span>}
        <div className="ch-pts" ref={num}>{pts}</div>
        <p>{pts === 1 ? "point" : "points"} in {fmt(r.secs)}</p>
        <p className="mute">{total ? Math.round((100 * pts) / total) : 0}% of words guessed. Best so far: {best}.</p>
      </section>
      {children}
      <Words title="Correct" cards={r.right} mark="✓" tone="ok" />
      <Words title="Skipped or missed" cards={r.wrong} mark="✕" tone="no" />
      <button className="btn primary" onClick={again}>{againLabel}</button>
      <button className="btn wide" onClick={back}>Change settings</button>
    </>
  );
}
