import type { NextFunction, Request, Response } from "express";
import {
  AUTH_COOKIE_NAME,
  userExists,
  verifyAccessToken,
} from "../services/auth/auth.service.js";
import { AppError } from "./errorHandler.js";

declare global {
  namespace Express {
    interface Request {
      /** Preenchido por `authenticate` com o `sub` do JWT já validado. */
      userId?: number;
    }
  }
}

// Cookie HttpOnly primeiro; o cabeçalho "Authorization: Bearer <token>" é aceito
// como alternativa para clientes que não usam cookies.
function extractToken(req: Request): string | null {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const cookieToken = cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }

  const header = req.headers.authorization;
  if (header) {
    const [scheme, token, ...rest] = header.split(" ");
    if (scheme?.toLowerCase() === "bearer" && token && rest.length === 0) {
      return token;
    }
  }

  return null;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    throw new AppError(401, "Autenticação necessária");
  }

  // Valida assinatura, algoritmo, emissor e expiração.
  const userId = verifyAccessToken(token);

  // O token pode ser válido e o usuário ter sido excluído depois.
  if (!(await userExists(userId))) {
    throw new AppError(401, "Autenticação necessária");
  }

  req.userId = userId;
  next();
}

/** Lê o ID do usuário autenticado; falha fechado se `authenticate` não rodou. */
export function requireUserId(req: Request): number {
  if (req.userId === undefined) {
    throw new AppError(401, "Autenticação necessária");
  }
  return req.userId;
}
