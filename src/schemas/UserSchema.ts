import { z } from "zod";
import { roleNamesSchema } from "./RoleSchema.js";
import { nameDepartmentSchema } from "./DepartmentSchema.js";
import { emailSchema } from "./EmailSchema.js";
import { MAX_INT4 } from "../global-consts.js";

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

// Tamanho mínimo e máximo, sem regras de composição (orientação do NIST/OWASP).
export const passwordSchema = z
  .string()
  .min(10, "Senha deve ter ao menos 10 caracteres")
  .max(128, "Senha deve ter no máximo 128 caracteres");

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
  department: nameDepartmentSchema.optional(),
});

export const updateUserSchema = z
  .strictObject({
    username: usernameSchema.optional(),
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
    department: nameDepartmentSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Informe ao menos um campo para atualizar",
  });

export const setUserDepartmentSchema = z.strictObject({
  departmentId: z.number().int().positive().max(MAX_INT4).nullable(),
});
