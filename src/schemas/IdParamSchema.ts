import { z } from "zod";
import { MAX_INT4 } from "../global-consts.js";

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_INT4),
});
