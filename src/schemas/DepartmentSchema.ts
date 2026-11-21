import { z } from "zod";
import { emailSchema } from "./EmailSchema.js";

export const nameDepartmentSchema = z
  .string()
  .trim()
  .min(3, "O nome do departamento deve ter ao menos 3 caracteres")
  .max(100, "O nome do departamento deve ter no máximo 100 caracteres")
  .regex(
    /^[A-Za-z0-9_.-]+$/,
    "O nome do departamento deve conter apenas letras, números, '_', '.' ou '-'",
  );

export const createDepartmentSchema = z.strictObject({
  name: nameDepartmentSchema,
  userEmail: emailSchema.optional(), // Department head
});

export const updateDepartmentSchema = z.strictObject({
  name: nameDepartmentSchema,
});
