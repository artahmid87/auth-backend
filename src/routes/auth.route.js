import { Router } from "express";
import {
  ChangeCurrentPassword,
  forgotPasswordRequest,
  getCurrentUser,
  loginUserController,
  logoutUser,
  refreshAccessToken,
  registerUser,
  resendEmailVerification,
  resetForgotPassword,
  verifyEmail,
} from "../controllers/auth.controller.js";
import {
  userChangeCurrentPasswordValidation,
  userForgotPasswordValidation,
  userLoginValidator,
  userRegisterValidator,
  userResetForgotPasswordValidator,
} from "../validators/index.js";
import { validate } from "../middlewares/validator.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const authRoute = Router();

//unsecure route
authRoute.post("/register", userRegisterValidator(), validate, registerUser);

authRoute.post("/login", userLoginValidator(), validate, loginUserController);

authRoute.get("/verify-email/:verificationToken", verifyEmail);

authRoute.post("/refresh-token", refreshAccessToken);

authRoute.post(
  "/forgot-password",
  userForgotPasswordValidation(),
  validate,
  forgotPasswordRequest
);

authRoute.post(
  "/reset-password:resetToken",
  userResetForgotPasswordValidator(),
  validate,
  resetForgotPassword
);

//verify secure route
authRoute.post("/logout", verifyJWT, logoutUser);

authRoute.get("/current-user", verifyJWT, getCurrentUser);

authRoute.post(
  "/change-password",
  verifyJWT,
  userChangeCurrentPasswordValidation,
  validate,
  ChangeCurrentPassword
);

authRoute.post(
  "/resend-email-verification",
  verifyJWT,
  resendEmailVerification
);

export { authRoute };
