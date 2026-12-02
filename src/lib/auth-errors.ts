/**
 * Traduz as mensagens de erro do login (que vêm em inglês) para um português gentil.
 */
const MESSAGES: { match: RegExp; text: string }[] = [
  {
    match: /sending confirmation|confirmation email|error sending|smtp/i,
    text: "O Supabase não conseguiu enviar o e-mail de confirmação. Desligue “Confirmar e-mail” em Autenticação → Login / Provedores → E-mail.",
  },
  {
    match: /database error saving new user|database error/i,
    text: "O banco de dados recusou o cadastro. Confira se o script 0001 foi executado no Editor SQL do Supabase.",
  },
  { match: /invalid api key|no api key|apikey/i, text: "A chave do Supabase configurada na Vercel está errada. Confira a variável NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY." },
  { match: /signups? not allowed|signup.*disabled/i, text: "Novos cadastros estão desligados no Supabase (Autenticação → Login / Provedores)." },
  { match: /provider is not enabled|unsupported provider/i, text: "Este jeito de entrar ainda não está ativado no Supabase." },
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
  const known = MESSAGES.find((m) => m.match.test(message));
  if (known) return known.text;
  // Erro desconhecido: mostramos o detalhe técnico para facilitar o conserto
  return `Algo deu errado. Tente de novo em instantes. (Detalhe técnico: ${message.slice(0, 160)})`;
}

/** Só aceita redirecionar para páginas do próprio app (evita links maliciosos) */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
