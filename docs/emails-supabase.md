# E-mails em português (Supabase)

Cole cada modelo em **Supabase → Autenticação → Modelos de e-mail** (*Authentication → Email Templates*).
Copie **exatamente** o que está entre as linhas, incluindo `{{ .ConfirmationURL }}`.

---

## 1. Confirmar cadastro (*Confirm signup*)

**Assunto:** `Confirme sua conta no Nurse Study 💜`

```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#2a2140">
  <h2 style="color:#6e51c4">Bem-vinda ao Nurse Study!</h2>
  <p>Falta só um passo para começar a estudar com a gente.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#6e51c4;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Confirmar minha conta</a></p>
  <p style="font-size:13px;color:#6b6380">Se você não criou esta conta, pode ignorar este e-mail.</p>
</div>
```

## 2. Recuperar senha (*Reset password*)

**Assunto:** `Crie uma nova senha no Nurse Study`

```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#2a2140">
  <h2 style="color:#6e51c4">Esqueceu a senha? Acontece!</h2>
  <p>Toque no botão abaixo para criar uma senha nova. O link vale por 1 hora.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#6e51c4;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Criar nova senha</a></p>
  <p style="font-size:13px;color:#6b6380">Se você não pediu isso, ignore este e-mail. Sua senha continua a mesma.</p>
</div>
```

## 3. Trocar e-mail (*Change email address*)

**Assunto:** `Confirme seu novo e-mail no Nurse Study`

```html
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#2a2140">
  <h2 style="color:#6e51c4">Confirme seu novo e-mail</h2>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#6e51c4;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Confirmar novo e-mail</a></p>
</div>
```
