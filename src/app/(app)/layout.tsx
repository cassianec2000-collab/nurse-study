import { AppShell } from "@/components/app-shell";

// Todas as abas do app usam a mesma moldura (menu lateral / barra inferior).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
