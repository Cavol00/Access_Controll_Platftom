import { decideAccess } from "../domain/accessDecision.js";
import { ValidationError } from "../errors.js";
import * as events from "../repositories/accessEvents.repository.js";
import * as rules from "../repositories/accessRules.repository.js";
import type { AccessEvent, AccessRequest, Role } from "../types.js";

/**
 * Servizio dello storico accessi: valida la richiesta, legge i fatti dal
 * database, fa decidere al motore e registra l'esito. L'esito non arriva mai
 * dal client: anche se il corpo contiene un campo `result`, viene ignorato.
 */

/**
 * Chi vede cosa (RF7): l'amministratore sicurezza vede tutto lo storico, il
 * responsabile di area solo gli eventi delle sue aree. Il controller ammette
 * solo questi due ruoli; qualunque altro ruolo qui non vedrebbe niente.
 *
 * I filtri (T14) arrivano dalla query string e si combinano tra loro e con la
 * restrizione per aree: un responsabile che filtra un'area non sua riceve [].
 */
export function listEvents(viewer: { operatorId: number; role: Role }, query: unknown = {}): AccessEvent[] {
  const filters = parseFilters(query);
  if (viewer.role === "admin_sicurezza") return events.find(filters);
  if (viewer.role === "responsabile_area") return events.find(filters, viewer.operatorId);
  return [];
}

const FILTER_NAMES = ["badge", "door", "area", "from", "to", "result"] as const;
const RESULTS = ["ACCESS_GRANTED", "ACCESS_DENIED"] as const;

/**
 * Valida i filtri della query string. Un parametro sbagliato dà 400 con un
 * messaggio chiaro invece di essere ignorato: un errore di battitura come
 * `?resul=ACCESS_DENIED` altrimenti restituirebbe tutto lo storico e
 * sembrerebbe un filtro che funziona.
 */
function parseFilters(query: unknown): events.EventFilters {
  const source = (typeof query === "object" && query !== null ? query : {}) as Record<string, unknown>;
  const filters: events.EventFilters = {};

  for (const [name, raw] of Object.entries(source)) {
    if (!(FILTER_NAMES as readonly string[]).includes(name)) {
      throw new ValidationError(`filtro sconosciuto: ${name} (ammessi: ${FILTER_NAMES.join(", ")})`);
    }
    // ?badge=A&badge=B arriva come array: un solo valore per filtro.
    if (typeof raw !== "string" || raw.trim() === "") {
      throw new ValidationError(`il filtro ${name} deve avere un solo valore non vuoto`);
    }
    const value = raw.trim();

    switch (name) {
      case "badge":
        filters.badge = value;
        break;
      case "door":
        filters.door = value;
        break;
      case "area":
        if (!/^[1-9]\d*$/.test(value)) throw new ValidationError("area deve essere un id numerico positivo");
        filters.area = Number(value);
        break;
      case "from":
      case "to": {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) throw new ValidationError(`${name} deve essere una data ISO 8601`);
        // Con la sola data (2026-11-03) `to` vale fino alla fine di quel
        // giorno: altrimenti sarebbe la mezzanotte iniziale e gli eventi del
        // giorno stesso resterebbero fuori. Le date senza ora sono in UTC.
        if (name === "to" && /^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
        filters[name] = date.toISOString();
        break;
      }
      case "result":
        if (!(RESULTS as readonly string[]).includes(value)) {
          throw new ValidationError("result deve essere ACCESS_GRANTED o ACCESS_DENIED");
        }
        filters.result = value as (typeof RESULTS)[number];
        break;
    }
  }

  if (filters.from !== undefined && filters.to !== undefined && filters.from > filters.to) {
    throw new ValidationError("from deve essere precedente a to");
  }
  return filters;
}

export function requestAccess(body: unknown): AccessEvent {
  const request = parseRequest(body);

  const badge = rules.findBadgeByCode(request.badge_code);
  const door = rules.findDoorByCode(request.door_code);
  const authorizations = badge && door ? rules.findAuthorizations(badge.id, door.area_id) : [];

  const decision = decideAccess(badge, door !== undefined, authorizations, request.requested_at);
  return events.insert(request.badge_code, request.door_code, door?.area_id ?? null, request.requested_at, decision);
}

/** Valida il corpo della POST: servono badge e varco, l'orario è facoltativo. */
function parseRequest(body: unknown): AccessRequest {
  const source = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const { badge_code, door_code, requested_at } = source;

  if (
    typeof badge_code !== "string" || badge_code.trim() === "" ||
    typeof door_code !== "string" || door_code.trim() === ""
  ) {
    throw new ValidationError("badge_code e door_code sono obbligatori");
  }

  let at = new Date();
  if (requested_at !== undefined && requested_at !== null) {
    at = new Date(String(requested_at));
    if (Number.isNaN(at.getTime())) {
      throw new ValidationError("requested_at deve essere una data ISO 8601");
    }
  }

  return { badge_code: badge_code.trim(), door_code: door_code.trim(), requested_at: at };
}
