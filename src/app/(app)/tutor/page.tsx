import type { Metadata } from "next";
import { TutorClient } from "./tutor-client";
import { getTutorData, getViewer } from "@/lib/data";
import { DISCIPLINES, TUTOR_MODES } from "@/lib/sample-data";
import { isTtsConfigured } from "@/lib/ai/tts";
import { isAiConfigured, serverSpeechToText } from "@/lib/ai/config";

export const metadata: Metadata = { title: "Tutor" };

/** ABA 2 — TUTOR (chat por texto ou voz) */
export default async function TutorPage({ searchParams }: PageProps<"/tutor">) {
  const params = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const [viewer, data] = await Promise.all([getViewer(), getTutorData()]);

  // Vindo de um material ("Estudar só este") ou de uma disciplina ("Misturar")
  const materialId = first(params.material);
  const modo = first(params.modo);
  const tema = first(params.tema)?.slice(0, 120) ?? null;
  const discipline = DISCIPLINES.find((d) => d.slug === first(params.disciplina))?.name;
  const initialScope = data.materials.some((m) => m.id === materialId)
    ? { type: "material" as const, value: materialId! }
    : discipline
      ? { type: "disciplina" as const, value: discipline }
      : { type: "geral" as const, value: "" };

  return (
    <TutorClient
      studentInitial={viewer.name.charAt(0).toUpperCase()}
      materials={data.materials}
      mistakes={data.mistakes}
      initialScope={initialScope}
      naturalVoice={isTtsConfigured()}
      initialMode={TUTOR_MODES.some((m) => m.id === modo) ? modo! : "livre"}
      initialVoice={first(params.voz) === "1"}
      focus={tema}
      browserStt={isAiConfigured() && !serverSpeechToText()}
    />
  );
}
