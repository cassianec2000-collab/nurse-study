import type { Metadata } from "next";
import { TutorClient } from "./tutor-client";

export const metadata: Metadata = { title: "Tutor de Voz" };

/** ABA 2 — TUTOR DE VOZ */
export default function TutorPage() {
  return <TutorClient />;
}
