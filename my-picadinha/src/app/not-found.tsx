import Link from "next/link";
import { PenIcon } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <PenIcon size={72} />
        <h1 className="text-2xl font-extrabold">Ops, essa página não existe 💜</h1>
        <Link href="/" className="press rounded-2xl bg-aqua px-6 py-3 font-bold text-on-accent">
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
