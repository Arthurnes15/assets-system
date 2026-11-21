import { Router } from "express";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import deparmentRoutes from "./department.routes.js";
import assetRoutes from "./asset.route.js";

const router: Router = Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/departments", deparmentRoutes);
router.use("/assets", assetRoutes);

export default router;
