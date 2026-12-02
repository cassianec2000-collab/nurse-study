import { describe, expect, it } from "vitest";
import { friendlyDbError } from "./db-errors";

describe("erros do banco", () => {
  it("diz qual script rodar quando falta a tabela", () => {
    expect(friendlyDbError('relation "public.exam_tasks" does not exist')).toMatch(/TUDO_EM_UM/);
    expect(friendlyDbError("Could not find the table 'public.materials' in the schema cache")).toMatch(/TUDO_EM_UM/);
  });
  it("permissão, sessão e desconhecido", () => {
    expect(friendlyDbError("new row violates row-level security policy")).toMatch(/permissão/);
    expect(friendlyDbError("JWT expired")).toMatch(/sessão expirou/);
    expect(friendlyDbError("xyz", "Não salvei.")).toMatch(/Não salvei\. \(Detalhe técnico: xyz\)/);
  });
});
