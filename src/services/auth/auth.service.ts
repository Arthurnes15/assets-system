import jwt from "jsonwebtoken";
import { prisma } from "../../database/prisma.js";
import { AppError } from "../../middlewares/errorHandler.js";
import {
  getDummyHash,
  hashPassword,
  verifyPassword,
} from "./password.service.js";
import {
  DEFAULT_ROLE_NAME,
  handleWriteError,
  publicUserSelect,
} from "../user/user.service.js";
import type { RegisterUserInput } from "../../interfaces/auth/RegisterUserInput.js";
import type { LoginInput } from "../../interfaces/auth/LoginInput.js";

// ---------------------------------------------------------------------------
// Configuração (A07: segredo só em variável de ambiente; falha ao iniciar se
// estiver ausente ou fraco, em vez de rodar de forma insegura)
// ---------------------------------------------------------------------------
const JWT_ALGORITHM = "HS256";
const JWT_ISSUER = "assets-system";

function loadJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET não definido ou curto demais (mínimo de 32 caracteres). " +
        "Gere um com: openssl rand -base64 48",
    );
  }
  return secret;
}

function loadTokenTtlSeconds(): number {
  const ttl = Number(process.env.JWT_EXPIRES_IN_SECONDS || "3600");
  if (!Number.isInteger(ttl) || ttl <= 0) {
    throw new Error("JWT_EXPIRES_IN_SECONDS deve ser um inteiro positivo");
  }
  return ttl;
}

const JWT_SECRET = loadJwtSecret();

export const TOKEN_TTL_SECONDS = loadTokenTtlSeconds();
export const AUTH_COOKIE_NAME = process.env.COOKIE_NAME || "access_token";

// Mensagem única para qualquer falha de credencial (sem enumeração de usuários).
const INVALID_CREDENTIALS_MESSAGE = "Credenciais inválidas";

// ---------------------------------------------------------------------------
// Token
// ---------------------------------------------------------------------------

/** O token carrega só a identidade (`sub`). Permissões são sempre lidas do banco. */
export function signAccessToken(userId: number): string {
  return jwt.sign({}, JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    subject: String(userId),
    issuer: JWT_ISSUER,
    expiresIn: TOKEN_TTL_SECONDS,
  });
}

/** Valida assinatura, algoritmo fixo, emissor e expiração; devolve o ID do usuário. */
export function verifyAccessToken(token: string): number {
  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, JWT_SECRET, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
    });
  } catch {
    throw new AppError(401, "Token inválido ou expirado");
  }

  if (typeof payload === "string" || typeof payload.sub !== "string") {
    throw new AppError(401, "Token inválido ou expirado");
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError(401, "Token inválido ou expirado");
  }

  return userId;
}

export async function userExists(userId: number): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  return user !== null;
}

export async function register(input: RegisterUserInput) {
  // O hash é calculado fora da transação para não mantê-la aberta durante o Argon2.
  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.$transaction(async (tx) => {
      const duplicate = await tx.user.findFirst({
        where: {
          OR: [{ username: input.username }, { email: input.email }],
        },
        select: { id: true },
      });
      if (duplicate) {
        // Não revela se foi o username ou o email que já existe.
        throw new AppError(409, "Username ou email já em uso");
      }

      // A01: o cadastro público sempre recebe o papel inicial; o cliente não escolhe.
      const defaultRole = await tx.role.findUnique({
        where: { name: DEFAULT_ROLE_NAME },
        select: { id: true },
      });
      if (!defaultRole) {
        throw new AppError(500, "Erro de configuração do servidor");
      }

      // Usuário e UserRole são gravados juntos: ou os dois, ou nenhum.
      return tx.user.create({
        data: {
          username: input.username,
          email: input.email,
          password: passwordHash,
          roles: { create: { roleId: defaultRole.id } },
        },
        select: publicUserSelect,
      });
    });
  } catch (error) {
    // Cobre a corrida em que dois cadastros iguais passam pela checagem ao mesmo
    // tempo: a restrição UNIQUE do banco é a garantia final.
    handleWriteError(error);
  }
}

export async function login(input: LoginInput) {
  const identifier = input.identifier.trim();

  // Username não aceita "@" (ver schema), então um identificador com "@" nunca
  // colide com o username de outra pessoa.
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier.toLowerCase() }, { username: identifier }],
    },
    select: { ...publicUserSelect, password: true },
  });

  // A07: sempre executa uma verificação de hash, mesmo sem usuário, para igualar o tempo.
  const hashToCheck = user?.password ?? (await getDummyHash());
  const passwordMatches = await verifyPassword(hashToCheck, input.password);

  if (!user || !passwordMatches) {
    throw new AppError(401, INVALID_CREDENTIALS_MESSAGE);
  }

  const { password: _passwordHash, ...publicUser } = user;
  return { token: signAccessToken(user.id), user: publicUser };
}

// ---------------------------------------------------------------------------
// Usuário autenticado
// ---------------------------------------------------------------------------

/** Perfil do próprio usuário (o ID vem do token, nunca do cliente). */
export async function getProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...publicUserSelect,
      roles: {
        select: {
          role: {
            select: {
              name: true,
              permissions: {
                select: { permission: { select: { code: true } } },
              },
            },
          },
        },
      },
      department: { select: { name: true } },
    },
  });
  if (!user) {
    throw new AppError(401, "Autenticação necessária");
  }

  const { roles, ...rest } = user;
  const permissions = new Set<string>();

  roles.forEach(({ role }) => {
    role.permissions.forEach(({ permission }) => {
      permissions.add(permission.code);
    });
  });

  return {
    ...rest,
    roles: roles.map(({ role }) => role.name),
    // Informativo: a autorização real é sempre refeita no banco por `authorize`.
    permissions: [...permissions].sort(),
  };
}
