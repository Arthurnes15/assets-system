import type { RequestHandler } from "express";
import { userHasPermission } from "../services/auth/authorization.service.js";
import { AppError } from "./errorHandler.js";
import { requireUserId } from "./authenticate.js";
import type { PermissionCode } from "../types/permissions/PermissionCode.js";

/**
 * A01: nega por padrão. Deve vir DEPOIS de `authenticate` na cadeia de rotas.
 * A decisão é tomada a cada requisição, consultando o banco; nada do cliente
 * (corpo, query, cabeçalhos, claims do token) influencia a permissão.
 *
 * Uso: router.get("/", authorize("user:read"), controller.list)
 */
export function authorize(permissionCode: PermissionCode): RequestHandler {
  return async (req, _res, next) => {
    const userId = requireUserId(req);

    const allowed = await userHasPermission(userId, permissionCode);
    if (!allowed) {
      throw new AppError(
        403,
        "Você não tem permissão para realizar esta operação",
      );
    }

    next();
  };
}
