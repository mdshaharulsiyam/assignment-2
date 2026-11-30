import { Router } from "express";
import validateRequest from "../../middleware/validate.middleware.js";
import { authValidation } from "./auth.validation.js";
import { authController } from "./auth.controller.js";

const router = Router();

router.post(
  "/signup",
  validateRequest(authValidation.signupSchema),
  authController.signupUser,
);

router.post(
  "/login",
  validateRequest(authValidation.loginSchema),
  authController.loginUser,
);

export const authRoute = router;
