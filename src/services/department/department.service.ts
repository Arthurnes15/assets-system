import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../database/prisma.js";
import type { RegisterDepartmentInput } from "../../interfaces/department/RegisterDepartmentInput.js";
import type { UpdateDepartmentInput } from "../../interfaces/department/UpdateDepartmentInput.js";
import {
  AppError,
  isPrismaKnownError,
} from "../../middlewares/errorHandler.js";

export const DEPARTMENT_HEAD_ROLE = "department_manager";

const departmentSelect = {
  id: true,
  name: true,
  userId: true,
} as const satisfies Prisma.DepartmentSelect;

async function resolveDepartmentHead(
  email: string,
): Promise<{ id: number; departmentId: number | null }> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      departmentId: true,
      roles: {
        where: { role: { name: DEPARTMENT_HEAD_ROLE } },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!user) {
    throw new AppError(404, "Usuário não encontrado");
  }
  if (user.roles.length === 0) {
    throw new AppError(
      422,
      `O usuário precisa ter o papel ${DEPARTMENT_HEAD_ROLE} para chefiar um departamento`,
    );
  }

  return { id: user.id, departmentId: user.departmentId };
}

export async function createDepartment(input: RegisterDepartmentInput) {
  const data: Prisma.DepartmentCreateInput = { name: input.name };

  if (input.userEmail !== undefined) {
    const head = await resolveDepartmentHead(input.userEmail);

    if (head.departmentId !== null) {
      throw new AppError(422, "O usuário já pertence a outro departamento");
    }

    data.head = { connect: { id: head.id } };

    // O usuário que se tornará chefe do departamento  é removido do seu antigo departamento e vinculado ao que irá chefiar
    data.members = { connect: { id: head.id } };
  }

  try {
    return await prisma.department.create({ data, select: departmentSelect });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      // O email informado não pertence a nenhum usuário.
      throw new AppError(404, "Usuário não encontrado");
    }
    if (isPrismaKnownError(error, "P2002")) {
      // Hoje a única constraint única na criação é a de Department.userId.
      throw new AppError(409, "Este usuário já é chefe de outro departamento");
    }
    throw error;
  }
}

export async function listDepartments(page: number, limit: number) {
  const [data, total] = await prisma.$transaction([
    prisma.department.findMany({
      select: departmentSelect,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.department.count(),
  ]);

  return { data, page, limit, total };
}

export async function getDepartmentById(id: number) {
  const department = await prisma.department.findUnique({
    where: { id },
    select: departmentSelect,
  });

  if (!department) {
    throw new AppError(404, "Departamento não encontrado");
  }

  return department;
}

export async function updateDepartment(
  id: number,
  input: UpdateDepartmentInput,
) {
  // Allowlist: só o nome é alterável aqui. O chefe tem funções próprias.
  const data: Prisma.DepartmentUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;

  try {
    return await prisma.department.update({
      where: { id },
      data,
      select: departmentSelect,
    });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(404, "Departamento não encontrado");
    }
    if (isPrismaKnownError(error, "P2002")) {
      // Aqui só o nome é alterado, então a falha é sempre nome repetido.
      throw new AppError(409, "Já existe um departamento com esse nome");
    }
    throw error;
  }
}

export async function deleteDepartment(id: number): Promise<void> {
  try {
    await prisma.department.delete({ where: { id } });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(404, "Departamento não encontrado");
    }
    if (isPrismaKnownError(error, "P2003")) {
      // Violação de chave estrangeira: ainda há registros que impedem a exclusão.
      throw new AppError(
        409,
        "O departamento possui registros vinculados e não pode ser excluído",
      );
    }
    throw error;
  }
}

export async function removeDepartmentHead(id: number) {
  try {
    return await prisma.department.update({
      where: { id },
      data: { head: { disconnect: true } },
      select: departmentSelect,
    });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(404, "Departamento não encontrado");
    }
    throw error;
  }
}

export async function changeDepartmentHead(id: number, userEmail: string) {
  // As duas buscas são independentes e rodam em paralelo.
  const [department, head] = await Promise.all([
    prisma.department.findUnique({ where: { id }, select: { id: true } }),
    resolveDepartmentHead(userEmail),
  ]);

  if (!department) {
    throw new AppError(404, "Departamento não encontrado");
  }

  // Regra de negócio: o chefe precisa ser membro do próprio departamento.
  if (head.departmentId !== id) {
    throw new AppError(
      422,
      "O usuário precisa ser membro do departamento para chefiá-lo",
    );
  }

  try {
    return await prisma.department.update({
      // A condição de membro também vai no where: se o usuário sair do departamento
      // entre a verificação e a gravação, a atualização não acontece (P2025).
      where: { id, members: { some: { id: head.id } } },
      data: { head: { connect: { id: head.id } } },
      select: departmentSelect,
    });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(
        404,
        "Departamento não encontrado, ou o usuário deixou de ser membro dele",
      );
    }
    if (isPrismaKnownError(error, "P2002")) {
      throw new AppError(409, "Este usuário já é chefe de outro departamento");
    }
    throw error;
  }
}
