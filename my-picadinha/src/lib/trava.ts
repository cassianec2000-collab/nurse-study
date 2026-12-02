"use client";
/**
 * Trava da aba Fotos: PIN e/ou Face ID / digital (biometria do próprio celular).
 * Fica guardada só neste aparelho. O PIN é guardado "embaralhado" (hash), nunca em texto.
 */

const k = (uid: string, what: string) => `mp:trava:${what}:${uid}`;
const UNLOCK_MINUTES = 5;

const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hashPin(pin: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 150_000 }, key, 256);
  return b64(bits);
}

export function lockEnabled(uid: string): boolean {
  try {
    return Boolean(localStorage.getItem(k(uid, "pin")));
  } catch {
    return false;
  }
}
export function biometricEnabled(uid: string): boolean {
  try {
    return Boolean(localStorage.getItem(k(uid, "bio")));
  } catch {
    return false;
  }
}

export async function setPin(uid: string, pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  localStorage.setItem(k(uid, "pin"), JSON.stringify({ salt: b64(salt), hash: await hashPin(pin, salt) }));
  markUnlocked(uid);
}

export async function checkPin(uid: string, pin: string): Promise<boolean> {
  const saved = JSON.parse(localStorage.getItem(k(uid, "pin")) ?? "null") as { salt: string; hash: string } | null;
  if (!saved) return true;
  const salt = new Uint8Array(new ArrayBuffer(16));
  salt.set(unb64(saved.salt));
  const ok = (await hashPin(pin, salt)) === saved.hash;
  if (ok) markUnlocked(uid);
  return ok;
}

export function removeLock(uid: string) {
  localStorage.removeItem(k(uid, "pin"));
  localStorage.removeItem(k(uid, "bio"));
  sessionStorage.removeItem(k(uid, "ate"));
}

export function markUnlocked(uid: string) {
  sessionStorage.setItem(k(uid, "ate"), String(Date.now() + UNLOCK_MINUTES * 60_000));
}
export function relock(uid: string) {
  sessionStorage.removeItem(k(uid, "ate"));
}
export function isUnlocked(uid: string): boolean {
  if (!lockEnabled(uid)) return true;
  try {
    return Number(sessionStorage.getItem(k(uid, "ate")) ?? 0) > Date.now();
  } catch {
    return false;
  }
}
/** Enquanto ela usa a aba, a trava não fecha */
export function keepUnlocked(uid: string) {
  if (isUnlocked(uid)) markUnlocked(uid);
}

export const biometricSupported = () => typeof window !== "undefined" && "PublicKeyCredential" in window && !!navigator.credentials;

export async function enableBiometric(uid: string, name: string): Promise<boolean> {
  if (!biometricSupported()) return false;
  const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
  if (!available) return false;
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "My Picadinha", id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: name || "minha conta", displayName: name || "My Picadinha" },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) return false;
  localStorage.setItem(k(uid, "bio"), b64(cred.rawId));
  return true;
}

export async function unlockWithBiometric(uid: string): Promise<boolean> {
  const id = localStorage.getItem(k(uid, "bio"));
  if (!id) return false;
  try {
    const raw = unb64(id);
    const credId = new Uint8Array(new ArrayBuffer(raw.length));
    credId.set(raw);
    const ok = await navigator.credentials.get({
      publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: "public-key", id: credId }],
        userVerification: "required",
        timeout: 60_000,
      },
    });
    if (ok) markUnlocked(uid);
    return Boolean(ok);
  } catch {
    return false;
  }
}
