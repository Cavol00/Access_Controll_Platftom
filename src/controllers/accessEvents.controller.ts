import { Router } from "express";
import type { Session } from "../auth/sessions.js";
import { requireRole } from "../middleware/requireRole.js";
import { requireSimulatorKey } from "../middleware/simulatorKey.js";
import * as accessEventsService from "../services/accessEvents.service.js";

/**
 * Controller dello storico accessi: traduce HTTP ↔ servizio. Solo GET e POST:
 * lo storico non ha PUT, PATCH né DELETE. La POST arriva dal lettore badge e
 * richiede la sua chiave (T10); la GET la usano gli operatori e richiede il
 * login con un ruolo ammesso (T07): l'amministratore sicurezza vede tutto, il
 * responsabile di area solo le sue aree (T18, filtro nel servizio). La GET
 * accetta filtri in query string (T14), validati nel servizio.
 */
export const accessEventsRouter = Router();

accessEventsRouter.get("/", requireRole("admin_sicurezza", "responsabile_area"), (req, res, next) => {
  try {
    // requireRole ha messo in res.locals.operator la sessione di chi ha fatto il login.
    const operator = res.locals.operator as Session;
    // I filtri (T14) arrivano in query string: ?badge=&door=&area=&from=&to=&result=
    res.json(accessEventsService.listEvents(operator, req.query));
  } catch (error) {
    next(error);
  }
});

accessEventsRouter.post("/", requireSimulatorKey, (req, res, next) => {
  try {
    res.status(201).json(accessEventsService.requestAccess(req.body));
  } catch (error) {
    next(error);
  }
});
