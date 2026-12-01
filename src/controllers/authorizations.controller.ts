import { Router } from "express";
import type { Session } from "../auth/sessions.js";
import { requireRole } from "../middleware/requireRole.js";
import * as authorizationsService from "../services/authorizations.service.js";

/**
 * Controller delle autorizzazioni (T12, T13, T19). Creare e revocare: anche
 * il responsabile di area, ma solo sulle sue aree (il controllo dell'area è
 * nel servizio). Gli elenchi restano all'amministratore sicurezza.
 */

export const authorizationsRouter = Router();

const admin = requireRole("admin_sicurezza");
const adminOrManager = requireRole("admin_sicurezza", "responsabile_area");

authorizationsRouter.get("/", admin, (_req, res) => {
  res.json(authorizationsService.listAuthorizations());
});

authorizationsRouter.post("/", adminOrManager, (req, res, next) => {
  try {
    // requireRole ha messo in res.locals.operator la sessione di chi ha fatto il login.
    const operator = res.locals.operator as Session;
    res.status(201).json(authorizationsService.createAuthorization(req.body, operator));
  } catch (error) {
    next(error);
  }
});

authorizationsRouter.get("/changes", admin, (_req, res) => {
  res.json(authorizationsService.listChanges());
});

authorizationsRouter.post("/:id/revoke", adminOrManager, (req, res, next) => {
  try {
    const operator = res.locals.operator as Session;
    res.json(authorizationsService.revokeAuthorization(Number(req.params.id), operator));
  } catch (error) {
    next(error);
  }
});
