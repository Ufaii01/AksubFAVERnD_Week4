import { Router } from "express";
import AuthController from "../controllers/authController";
import { loginLimiter, registerLimiter } from "../middleware/rateLimiter";

const authRouter = Router();

authRouter.post("/register", registerLimiter, AuthController.register);
authRouter.post("/login", loginLimiter, AuthController.login);

export default authRouter;