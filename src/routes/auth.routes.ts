import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import {
  loginRateLimiter,
  registerRateLimiter,
} from "../middlewares/rateLimiter.js";

const router: Router = Router();

router.post("/register", registerRateLimiter, authController.register);
router.post("/login", loginRateLimiter, authController.login);
router.post("/logout", authController.logout);
router.get("/me", authenticate, authController.me);

export default router;
