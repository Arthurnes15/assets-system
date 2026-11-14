import { z } from "zod";

const MAX_INT4 = 2_147_483_647; // limite do tipo Int do PostgreSQL

// Sem "@" no username: assim ele nunca se confunde com um email no login.
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username deve ter ao menos 3 caracteres")
  .max(30, "Username deve ter no máximo 30 caracteres")
  .regex(
    /^[A-Za-z0-9_.-]+$/,
    "Username deve conter apenas letras, números, '_', '.' ou '-'",
  );

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email("Email inválido"))
  .transform((value) => value.toLowerCase());

// Tamanho mínimo e máximo, sem regras de composição (orientação do NIST/OWASP).
export const passwordSchema = z
  .string()
  .min(10, "Senha deve ter ao menos 10 caracteres")
  .max(128, "Senha deve ter no máximo 128 caracteres");

const roleNamesSchema = z
  .array(z.string().trim().min(1).max(50))
  .min(1, "Informe ao menos um papel")
  .max(10);

// strictObject rejeita campos desconhecidos (ex.: "roles" no cadastro público),
// o que impede mass assignment e tentativa de autopromoção.
export const registerSchema = z.strictObject({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.strictObject({
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(128),
});

export const createUserSchema = z.strictObject({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  roles: roleNamesSchema.optional(),
});

export const updateUserSchema = z
  .strictObject({
    username: usernameSchema.optional(),
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export const setRolesSchema = z.strictObject({
  roles: roleNamesSchema,
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_INT4),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
