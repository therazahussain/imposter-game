"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { setMuted } from "@/lib/fx";

const KEY = "guess-the-imposter-v1-mute"; // one sound setting for every game

export function Header({ title }: { title: string }) {
  const [mute, setMute] = useState(false);
  useEffect(() => {
    let saved = false;
    try { saved = localStorage.getItem(KEY) === "1"; } catch {}
    setMute(saved); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
    setMuted(saved);
  }, []);
  const toggle = () => {
    setMute(!mute);
    setMuted(!mute);
    try { localStorage.setItem(KEY, mute ? "0" : "1"); } catch {}
  };
  return (
    <header>
      <Link href="/" className="x back" aria-label="All games">‹</Link>
      <h1>{title}</h1>
      <button className="x" aria-label={mute ? "Turn sound on" : "Turn sound off"} onClick={toggle}>{mute ? "🔇" : "🔊"}</button>
    </header>
  );
}
