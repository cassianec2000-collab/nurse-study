/**
 * Traduz as mensagens de erro do login (que vêm em inglês) para um português gentil.
 */
const MESSAGES: { match: RegExp; text: string }[] = [
  { match: /invalid login credentials/i, text: "E-mail ou senha não conferem. Confira e tente de novo." },
  { match: /email not confirmed/i, text: "Falta confirmar seu e-mail. Abra a mensagem que enviamos e toque no link." },
  { match: /user already registered|already been registered/i, text: "Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha." },
  { match: /password should be at least|weak.?password/i, text: "A senha precisa ter pelo menos 8 caracteres, misturando letras e números." },
  { match: /rate limit|too many requests|security purposes/i, text: "Muitas tentativas seguidas. Espere um minutinho e tente de novo." },
  { match: /unable to validate email|invalid.*email/i, text: "Este e-mail não parece válido. Confira se digitou certinho." },
  { match: /same.*password|different from the old/i, text: "A nova senha precisa ser diferente da anterior." },
  { match: /expired|otp/i, text: "Este link expirou. Peça um novo e use em até 1 hora." },
  { match: /fetch|network/i, text: "Não consegui falar com o servidor. Confira sua internet." },
];

export function translateAuthError(message: string | undefined | null): string {
  if (!message) return "Algo deu errado. Tente de novo em instantes.";
  return MESSAGES.find((m) => m.match.test(message))?.text ?? "Algo deu errado. Tente de novo em instantes.";
}

/** Só aceita redirecionar para páginas do próprio app (evita links maliciosos) */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
