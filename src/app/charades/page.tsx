import type { Metadata } from "next";
import { Charades } from "@/components/Charades";
import "./charades.css";

export const metadata: Metadata = { title: "Charades" };

export default function Page() {
  return <Charades />;
}
