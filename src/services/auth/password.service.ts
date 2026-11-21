import { randomBytes } from "node:crypto";
import * as argon2 from "argon2";

// A07: Argon2id é a primeira recomendação da OWASP para armazenamento de senhas.
// Os parâmetros padrão da biblioteca (memória, iterações, paralelismo) já são
// superiores ao mínimo recomendado, e o salt é gerado automaticamente.
export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, { type: argon2.argon2id });
}

export async function verifyPassword(
  passwordHash: string,
  plainPassword: string,
): Promise<boolean> {
  try {
    return await argon2.verify(passwordHash, plainPassword);
  } catch {
    // Hash malformado ou erro interno: trata como credencial inválida.
    return false;
  }
}

// A07: usado no login quando o usuário não existe, para que o tempo de resposta
// seja parecido com o de um usuário existente (evita enumeração por timing).
let dummyHashPromise: Promise<string> | undefined;

export function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(randomBytes(16).toString("hex"));
  return dummyHashPromise;
}
