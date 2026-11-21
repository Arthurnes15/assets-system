import { z } from "zod";

export const roleNamesSchema = z
  .array(z.string().trim().min(1).max(50))
  .min(1, "Informe ao menos um papel")
  .max(10);

export const setRolesSchema = z.strictObject({
  roles: roleNamesSchema,
});
