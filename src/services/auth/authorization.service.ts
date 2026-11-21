import { prisma } from "../../database/prisma.js";
import type { PermissionCode } from "../../types/permissions/PermissionCode.js";

/*
 * A01: única fonte de verdade da autorização.
 * Percorre User → UserRole → Role → RolePermission → Permission e considera
 * TODOS os papéis do usuário: basta um deles possuir a permissão.
 * Não olha o nome do papel e não usa nada vindo do token ou do cliente.
 */
export async function userHasPermission(
  userId: number,
  permissionCode: PermissionCode,
): Promise<boolean> {
  const match = await prisma.rolePermission.findFirst({
    where: {
      permission: { code: permissionCode },
      role: { users: { some: { userId } } },
    },
    select: { id: true },
  });

  return match !== null;
}
