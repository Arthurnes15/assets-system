import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "../../generated/prisma/client.js";

/** Erro esperado: carrega o status HTTP e uma mensagem segura para o cliente. */
export class AppError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export function isPrismaKnownError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

// Erros do parser de JSON do Express (corpo malformado ou grande demais).
function bodyParserErrorType(error: unknown): string | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    typeof error.type === "string"
  ) {
    return error.type;
  }
  return null;
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "Rota não encontrada" });
}

// Precisa ter 4 parâmetros para o Express reconhecê-lo como tratador de erros.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Dados inválidos",
      details: err.issues.map((issue) => ({
        campo: issue.path.map(String).join("."),
        mensagem: issue.message,
      })),
    });
    return;
  }

  if (isPrismaKnownError(err, "P2002")) {
    res.status(409).json({ error: "Registro já existe" });
    return;
  }

  if (isPrismaKnownError(err, "P2025")) {
    res.status(404).json({ error: "Registro não encontrado" });
    return;
  }

  const parserError = bodyParserErrorType(err);
  if (parserError === "entity.parse.failed") {
    res.status(400).json({ error: "JSON inválido" });
    return;
  }
  if (parserError === "entity.too.large") {
    res.status(413).json({ error: "Corpo da requisição grande demais" });
    return;
  }

  // Nunca devolve detalhes internos (stack, SQL, caminhos) ao cliente.
  console.error(err);
  res.status(500).json({ error: "Erro interno do servidor" });
}
