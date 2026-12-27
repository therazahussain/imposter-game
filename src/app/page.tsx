import Link from "next/link";
import { Agent, Backdrop } from "@/components/art";

export default function Page() {
  return (
    <>
      <Backdrop />
      <main className="screen">
        <h1 className="menu-title">Game Night</h1>
        <p className="mute center">Pick a game. One phone is all you need.</p>

        <Link href="/imposter" className="game imposter">
          <span className="game-art" aria-hidden><Agent n={0} color="#2ce5c4" /><Agent n={2} color="#ffc145" /><Agent n={1} color="#ff3d7f" /></span>
          <h2>Guess the Imposter</h2>
          <p>Pass the phone, read your secret word, find who is faking it.</p>
          <span className="game-meta">3 to 12 players</span>
        </Link>

        <Link href="/charades" className="game charades">
          <span className="game-art" aria-hidden><span className="nod">TIGER</span></span>
          <h2>Charades</h2>
          <p>Phone on your forehead. Tilt down when you get it, tilt up to skip.</p>
          <span className="game-meta">2 or more players</span>
        </Link>
      </main>
    </>
  );
}
