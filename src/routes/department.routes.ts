import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import * as departamentController from "../controllers/department.controller.js";

const router: Router = Router();

// Toda rota deste arquivo exige login...
router.use(authenticate);

router.post("/", authorize("department:create"), departamentController.create);
router.get("/", authorize("department:read"), departamentController.list);
router.get("/:id", authorize("department:read"), departamentController.getById);
router.put(
  "/:id",
  authorize("department:update"),
  departamentController.update,
);
router.put(
  "/:id/changeHead",
  authorize("department:update"),
  departamentController.changeDepartmentHead,
);
router.put(
  "/:id/removeHead",
  authorize("department:update"),
  departamentController.removeDepartmentHead,
);
router.delete(
  "/:id",
  authorize("department:delete"),
  departamentController.remove,
);

export default router;
