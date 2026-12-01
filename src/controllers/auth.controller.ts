import { Router } from "express";
import { requireRole } from "../middleware/requireRole.js";
import * as authService from "../services/auth.service.js";
import { ROLES } from "../types.js";

export const authRouter = Router();

authRouter.post("/login", (req, res, next) => {
  try {
    res.json(authService.login(req.body));
  } catch (error) {
    next(error);
  }
});

// Logout (#93): serve una sessione valida, qualunque sia il ruolo. Il token è
// lo stesso header letto da requireRole; dopo la cancellazione riceve 401.
authRouter.post("/logout", requireRole(...ROLES), (req, res) => {
  const token = (req.header("Authorization") ?? "").slice("Bearer ".length);
  authService.logout(token);
  res.status(204).end();
});
