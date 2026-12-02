import { describe, expect, it } from "vitest";
import { safeNextPath, translateAuthError } from "./auth-errors";

describe("translateAuthError", () => {
  it("traduz erros conhecidos", () => {
    expect(translateAuthError("Invalid login credentials")).toMatch(/não conferem/);
    expect(translateAuthError("User already registered")).toMatch(/Já existe/);
    expect(translateAuthError("Email not confirmed")).toMatch(/confirmar/);
  });
  it("tem uma mensagem padrão", () => {
    expect(translateAuthError("xyz")).toMatch(/Algo deu errado/);
    expect(translateAuthError(undefined)).toMatch(/Algo deu errado/);
  });
});

describe("safeNextPath", () => {
  it("aceita caminhos internos", () => {
    expect(safeNextPath("/provas")).toBe("/provas");
  });
  it("bloqueia sites externos", () => {
    expect(safeNextPath("https://golpe.com")).toBe("/");
    expect(safeNextPath("//golpe.com")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});
