import { AppShell } from "@/components/app-shell";
import { getViewer } from "@/lib/data";

// Todas as abas do app usam a mesma moldura (menu lateral / barra inferior).
// Aqui descobrimos quem está logada para mostrar o nome no menu.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await getViewer();
  return (
    <AppShell user={{ name: viewer.name, semester: viewer.semester, demo: viewer.demo }}>
      {children}
    </AppShell>
  );
}
