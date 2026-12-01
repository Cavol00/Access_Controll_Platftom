import { Router, type RequestHandler } from "express";
import { requireRole } from "../middleware/requireRole.js";
import * as employeesService from "../services/employees.service.js";
import { parseId } from "../services/structure.service.js";

/**
 * Controller di dipendenti e badge (T09). Come la struttura fisica (T08),
 * tutte le rotte sono riservate all'amministratore sicurezza.
 */
export const employeesRouter = Router();
const admin = requireRole("admin_sicurezza");

/** Esegue il gestore e passa ogni errore al gestore centralizzato. */
function handle(fn: RequestHandler): RequestHandler {
  return (req, res, next) => {
    try {
      fn(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

employeesRouter.get("/employees", admin, (_req, res) => {
  res.json(employeesService.listEmployees());
});
employeesRouter.post("/employees", admin, handle((req, res) => {
  res.status(201).json(employeesService.createEmployee(req.body));
}));
employeesRouter.post("/employees/:id/badge", admin, handle((req, res) => {
  res.status(201).json(employeesService.assignBadge(parseId(String(req.params.id)), req.body));
}));
employeesRouter.post("/badges/:id/deactivate", admin, handle((req, res) => {
  res.json(employeesService.deactivateBadge(parseId(String(req.params.id))));
}));
