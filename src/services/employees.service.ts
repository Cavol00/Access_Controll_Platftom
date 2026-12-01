import { ConflictError, NotFoundError, ValidationError } from "../errors.js";
import * as employees from "../repositories/employees.repository.js";

/**
 * Servizio di dipendenti e badge (T09): valida i dati e applica le regole.
 * - un dipendente ha al massimo un badge (lo impone anche lo schema, con
 *   UNIQUE su badges.employee_id): il secondo riceve 409 con un messaggio chiaro;
 * - un codice badge è unico in tutto il sistema;
 * - un badge non si cancella, si disattiva: lo storico ne conserva il codice e
 *   dopo la disattivazione il motore di decisione nega l'accesso.
 */

type Body = Record<string, unknown>;

function asBody(body: unknown): Body {
  return (typeof body === "object" && body !== null ? body : {}) as Body;
}

function requiredText(body: Body, field: string): string {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ValidationError(`${field} è obbligatorio`);
  }
  return value.trim();
}

/** Controllo minimo: qualcosa prima e dopo una sola @. Non verifica che la casella esista. */
function validEmail(email: string): string {
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new ValidationError("email non valida");
  return email.toLowerCase();
}

function checkBadgeCodeFree(code: string): void {
  if (employees.badgeCodeExists(code)) throw new ConflictError("esiste già un badge con questo codice");
}

export const listEmployees = employees.listEmployees;

export function createEmployee(body: unknown): employees.Employee {
  const b = asBody(body);
  const name = requiredText(b, "name");
  const email = validEmail(requiredText(b, "email"));
  const badgeCode = b.badge_code === undefined ? null : requiredText(b, "badge_code");
  if (employees.emailExists(email)) throw new ConflictError("esiste già un dipendente con questa email");
  if (badgeCode !== null) checkBadgeCodeFree(badgeCode);
  return employees.createEmployee(name, email, badgeCode);
}

export function assignBadge(employeeId: number, body: unknown): employees.Badge {
  const code = requiredText(asBody(body), "code");
  const employee = employees.findEmployee(employeeId);
  if (!employee) throw new NotFoundError("dipendente non trovato");
  if (employee.badge) {
    throw new ConflictError(
      `il dipendente ha già il badge ${employee.badge.code}: un dipendente può avere un solo badge`,
    );
  }
  checkBadgeCodeFree(code);
  return employees.assignBadge(employeeId, code);
}

/** Disattivare un badge già disattivato non è un errore: il risultato è lo stesso. */
export function deactivateBadge(id: number): employees.Badge {
  if (!employees.findBadge(id)) throw new NotFoundError("badge non trovato");
  return employees.deactivateBadge(id);
}
