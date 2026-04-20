import { Router } from "express";
import {
  loginClient,
  registerClient,
  setRefreshTokenCookie
} from "../services/authService.js";

const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const result = await registerClient(req.body);
    setRefreshTokenCookie(res, result.refreshToken);

    return res.status(201).json({
      status: "success",
      client: result.client,
      accessToken: result.accessToken
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const result = await loginClient(req.body);
    setRefreshTokenCookie(res, result.refreshToken);

    return res.json({
      status: "success",
      client: result.client,
      accessToken: result.accessToken
    });
  } catch (error) {
    next(error);
  }
});

export default authRouter;
