/**
 * Lista das abas do app. Para renomear ou reordenar uma aba, mude aqui.
 */
import {
  BookOpenText,
  BriefcaseMedical,
  ChartNoAxesColumnIncreasing,
  GraduationCap,
  House,
  MessageCircleHeart,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; description: string };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Início", icon: House, description: "Seu dia de estudos" },
  { href: "/tutor", label: "Tutor IA", icon: MessageCircleHeart, description: "Converse por texto ou voz" },
  { href: "/materiais", label: "Materiais", icon: BookOpenText, description: "PDFs, fotos e slides" },
  { href: "/provas", label: "Provas", icon: GraduationCap, description: "Questões e flashcards" },
  { href: "/estagio", label: "Estágio", icon: Stethoscope, description: "Guias e procedimentos" },
  { href: "/carreira", label: "Carreira", icon: BriefcaseMedical, description: "Entrevistas e metas" },
  { href: "/progresso", label: "Progresso", icon: ChartNoAxesColumnIncreasing, description: "Sua evolução" },
];

/** No celular cabem 5 itens na barra inferior; o resto fica em "Mais". */
export const MOBILE_PRIMARY = ["/", "/materiais", "/tutor", "/provas"];

/** Diz se a aba está ativa para o endereço atual */
export function isActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
