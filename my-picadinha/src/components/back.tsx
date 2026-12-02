import Link from "next/link";

export function Back({ href = "/mais" }: { href?: string }) {
  return (
    <Link href={href} className="press -ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 pt-2 font-bold text-lilac-strong">
      ‹ Voltar
    </Link>
  );
}
