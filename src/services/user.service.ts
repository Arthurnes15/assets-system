import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../database/prisma.js";
import type { CreateUserInput } from "../interfaces/users/CreateUserInput.js";
import type { UpdateUserInput } from "../interfaces/users/UpdateUserInput.js";
import { AppError, isPrismaKnownError } from "../middlewares/errorHandler.js";
import { userHasPermission } from "./authorization.service.js";
import { hashPassword } from "./password.service.js";

// Papel já existente no banco, atribuído a quem se cadastra. Nunca é criado aqui.
export const DEFAULT_ROLE_NAME = "user";

// Campos que podem sair da API. `password` (hash) fica de fora de propósito.
export const publicUserSelect = {
  id: true,
  username: true,
  email: true,
  createdAt: true,
} as const satisfies Prisma.UserSelect;

const userWithRolesSelect = {
  ...publicUserSelect,
  roles: { select: { role: { select: { name: true } } } },
} as const satisfies Prisma.UserSelect;

type UserWithRoles = Prisma.UserGetPayload<{ select: typeof userWithRolesSelect }>;

function toUserDto(user: UserWithRoles) {
  const { roles, ...rest } = user;
  return { ...rest, roles: roles.map(({ role }) => role.name) };
}

/** Converte erros conhecidos do Prisma em erros HTTP; repassa os demais. */
export function handleWriteError(error: unknown): never {
  if (isPrismaKnownError(error, "P2002")) {
    throw new AppError(409, "Username ou email já em uso");
  }
  if (isPrismaKnownError(error, "P2025")) {
    throw new AppError(404, "Usuário não encontrado");
  }
  throw error;
}

// Busca os papéis pelo nome. Exige que TODOS existam: nunca cria papéis.
async function resolveRoleIds(roleNames: string[]): Promise<number[]> {
  const roles = await prisma.role.findMany({
    where: { name: { in: roleNames } },
    select: { id: true },
  });
  if (roles.length !== roleNames.length) {
    throw new AppError(400, "Um ou mais papéis informados não existem");
  }
  return roles.map((role) => role.id);
}

export async function listUsers(page: number, limit: number) {
  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      select: userWithRolesSelect,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count(),
  ]);

  return { data: rows.map(toUserDto), page, limit, total };
}

export async function getUserById(id: number) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: userWithRolesSelect,
  });
  if (!user) {
    throw new AppError(404, "Usuário não encontrado");
  }
  return toUserDto(user);
}

export async function createUser(input: CreateUserInput, actorId: number) {
  const requestedRoles = input.roles ? [...new Set(input.roles)] : undefined;

  // A01: quem tem só `user:create` não pode criar um administrador.
  // Escolher papéis exige também `role:manage` (mesma consulta RBAC central).
  if (requestedRoles && !(await userHasPermission(actorId, "role:manage"))) {
    throw new AppError(403, "Você não tem permissão para atribuir papéis");
  }

  const roleIds = await resolveRoleIds(requestedRoles ?? [DEFAULT_ROLE_NAME]);
  const passwordHash = await hashPassword(input.password);

  try {
    // Criação aninhada: usuário e UserRole são gravados de forma atômica.
    const user = await prisma.user.create({
      data: {
        username: input.username,
        email: input.email,
        password: passwordHash,
        roles: { create: roleIds.map((roleId) => ({ roleId })) },
      },
      select: userWithRolesSelect,
    });
    return toUserDto(user);
  } catch (error) {
    handleWriteError(error);
  }
}

export async function updateUser(id: number, input: UpdateUserInput) {
  // A01 (mass assignment): só campos permitidos entram em `data`.
  // Papéis, id e createdAt nunca são alterados por aqui.
  const data: Prisma.UserUpdateInput = {};
  if (input.username !== undefined) data.username = input.username;
  if (input.email !== undefined) data.email = input.email;
  if (input.password !== undefined) {
    data.password = await hashPassword(input.password);
  }

  try {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: userWithRolesSelect,
    });
    return toUserDto(user);
  } catch (error) {
    handleWriteError(error);
  }
}

export async function deleteUser(id: number, actorId: number): Promise<void> {
  // Evita que um administrador se exclua e deixe o sistema sem acesso.
  if (id === actorId) {
    throw new AppError(403, "Você não pode excluir a própria conta");
  }

  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    handleWriteError(error);
  }
}

/** Substitui o conjunto de papéis do usuário. Protegido por `role:manage` na rota. */
export async function setUserRoles(
  targetId: number,
  roleNames: string[],
  actorId: number,
) {
  // Ninguém altera os próprios papéis (bloqueia autopromoção e autorrebaixamento).
  if (targetId === actorId) {
    throw new AppError(403, "Você não pode alterar os próprios papéis");
  }

  const roleIds = await resolveRoleIds([...new Set(roleNames)]);

  try {
    await prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id: targetId },
        select: { id: true },
      });
      if (!target) {
        throw new AppError(404, "Usuário não encontrado");
      }

      await tx.userRole.deleteMany({ where: { userId: targetId } });
      await tx.userRole.createMany({
        data: roleIds.map((roleId) => ({ userId: targetId, roleId })),
      });
    });
  } catch (error) {
    handleWriteError(error);
  }

  return getUserById(targetId);
}
