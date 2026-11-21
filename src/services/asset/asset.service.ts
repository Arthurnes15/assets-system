import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../database/prisma.js";
import type { RegisterAssetInput } from "../../interfaces/asset/RegisterAssetInput.js";
import type { UpdateAssetInput } from "../../interfaces/asset/UpdateAssetInput.js";
import {
  AppError,
  isPrismaKnownError,
} from "../../middlewares/errorHandler.js";

// Retorna só IDs: quem tem asset:create pode não ter user:read, então o
// ativo não deve devolver dados pessoais do usuário atribuído.
const assetSelect = {
  id: true,
  description: true,
  userId: true,
  departmentId: true,
  createdAt: true,
} as const satisfies Prisma.AssetSelect;

export async function createAsset(input: RegisterAssetInput) {
  // As duas buscas são independentes e rodam em paralelo.
  const data: Prisma.AssetCreateInput = { description: input.description };

  // Só a descrição é obrigatória; usuário e departamento entram se informados.
  if (input.userEmail !== undefined) {
    data.user = { connect: { email: input.userEmail } };
  }
  if (input.department !== undefined) {
    data.department = { connect: { name: input.department } };
  }

  try {
    // Uma única escrita: o ativo nasce já atribuído, ou não é criado.
    return await prisma.asset.create({ data, select: assetSelect });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      // Usuário ou departamento foi excluído entre a busca e a criação.
      throw new AppError(404, "Usuário ou departamento não encontrado");
    }
    throw error;
  }
}

export async function listAssets(page: number, limit: number) {
  const [data, total] = await prisma.$transaction([
    prisma.asset.findMany({
      select: assetSelect,
      orderBy: { id: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.asset.count(),
  ]);

  return { data, page, limit, total };
}

export async function getAssetById(id: number) {
  const asset = await prisma.asset.findUnique({
    where: { id },
    select: assetSelect,
  });

  if (!asset) {
    throw new AppError(404, "Ativo não encontrado");
  }

  return asset;
}

export async function updateAsset(id: number, input: UpdateAssetInput) {
  const data: Prisma.AssetUpdateInput = {};
  if (input.description !== undefined) data.description = input.description;

  if (input.description !== undefined) data.description = input.description;
  if (input.userEmail !== undefined) {
    data.user = { connect: { email: input.userEmail } };
  }
  if (input.department !== undefined) {
    data.department = { connect: { name: input.department } };
  }

  try {
    return await prisma.asset.update({
      where: { id },
      data,
      select: assetSelect,
    });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      // Pode ser o ativo, o usuário ou o departamento; a mensagem não distingue.
      throw new AppError(404, "Ativo, usuário ou departamento não encontrado");
    }
    throw error;
  }
}

export async function deleteAsset(id: number): Promise<void> {
  try {
    await prisma.asset.delete({ where: { id } });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(404, "Ativo não encontrado");
    }
    throw error;
  }
}

export async function assignAssetUser(id: number, userEmail: string) {
  try {
    return await prisma.asset.update({
      where: { id },
      data: { user: { connect: { email: userEmail } } },
      select: assetSelect,
    });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(404, "Ativo ou usuário não encontrado");
    }
    throw error;
  }
}

export async function unassignAssetUser(id: number) {
  try {
    return await prisma.asset.update({
      where: { id },
      data: { user: { disconnect: true } },
      select: assetSelect,
    });
  } catch (error) {
    if (isPrismaKnownError(error, "P2025")) {
      throw new AppError(404, "Ativo não encontrado");
    }
    throw error;
  }
}
