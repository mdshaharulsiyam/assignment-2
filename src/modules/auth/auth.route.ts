import { Router } from "express";
import validateRequest from "../../middleware/validate.middleware";
import { authValidation } from "./auth.validation";
import { authController } from "./auth.controller";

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