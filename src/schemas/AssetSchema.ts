import { z } from "zod";
import { nameDepartmentSchema } from "./DepartmentSchema.js";
import { emailSchema } from "./EmailSchema.js";

export const descriptionSchema = z
  .string()
  .trim()
  .min(3, "Descrição deve ter ao menos 3 caracteres")
  .max(100, "Descrição deve ter no máximo 100 caracteres")
  .regex(
    /^[A-Za-z0-9_.-]+$/,
    "Descrição deve conter apenas letras, números, '_', '.' ou '-'",
  );

export const createAssetSchema = z.strictObject({
  description: descriptionSchema,
  user: emailSchema.optional(),
  department: nameDepartmentSchema.optional(),
});

export const updateAssetSchema = z.strictObject({
  description: descriptionSchema.optional(),
  userEmail: emailSchema.optional(),
  department: nameDepartmentSchema.optional(),
});
