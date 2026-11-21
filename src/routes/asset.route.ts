import { Router } from "express";
import { authorize } from "../middlewares/authorize.js";
import * as assetController from "../controllers/asset.controller.js";
import { authenticate } from "../middlewares/authenticate.js";

const router: Router = Router();

// Toda rota deste arquivo exige login...
router.use(authenticate);

router.post("/", authorize("asset:create"), assetController.create);
router.get("/", authorize("asset:create"), assetController.list);
router.get("/:id", authorize("asset:create"), assetController.getById);
router.patch("/:id", authorize("asset:update"), assetController.update);
router.put(
  "/:id/assignUser",
  authorize("asset:update"),
  assetController.assignAssetUser,
);
router.put(
  "/:id/unassignUser",
  authorize("asset:update"),
  assetController.unassignAssetUser,
);
router.delete("/:id", authorize("asset:delete"), assetController.remove);

export default router;
