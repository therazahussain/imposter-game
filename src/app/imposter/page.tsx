import type { Metadata } from "next";
import { Game } from "@/components/Game";

export const metadata: Metadata = { title: "Guess the Imposter" };

export default function Page() {
  return <Game />;
}
