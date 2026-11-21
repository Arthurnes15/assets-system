import { Router } from "express";
import * as userController from "../controllers/user.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";

const router: Router = Router();

// Toda rota deste arquivo exige login...
router.use(authenticate);

// ...e uma permissão específica, verificada no banco a cada requisição.
router.post("/", authorize("user:create"), userController.create);
router.get("/", authorize("user:read"), userController.list);
router.get("/:id", authorize("user:read"), userController.getById);
router.patch("/:id", authorize("user:update"), userController.update);
router.delete("/:id", authorize("user:delete"), userController.remove);

// Atribuição de papéis: permissão própria, separada do CRUD comum.
router.put("/:id/roles", authorize("role:manage"), userController.setRoles);

// Atribuição de departamento
router.put(
  "/:id",
  authorize("department:update"),
  userController.setUserDepartment,
);

export default router;
