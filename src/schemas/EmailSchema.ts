import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email("Email inválido"))
  .transform((value) => value.toLowerCase());
