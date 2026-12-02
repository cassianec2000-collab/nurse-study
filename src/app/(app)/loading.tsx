import { Skeleton } from "@/components/ui";

/** Enquanto a página carrega, mostra blocos "brilhando" no lugar do conteúdo */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Carregando" className="space-y-4">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-40 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}
