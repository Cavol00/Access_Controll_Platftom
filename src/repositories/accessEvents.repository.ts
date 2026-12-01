import { db } from "../db.js";
import type { AccessEvent, Decision } from "../types.js";

/**
 * Repository dello storico accessi. Espone solo inserimento e lettura: non
 * esiste una funzione di modifica o cancellazione, e il database la
 * rifiuterebbe comunque (trigger in schema.sql).
 */

const SELECT_EVENT =
  "SELECT id, badge_code, door_code, area_id, requested_at, result, reason, recorded_at FROM access_events";

const ORDER = "ORDER BY requested_at DESC, id DESC";

/**
 * Filtri dello storico (T14). Ogni campo è facoltativo; i campi presenti si
 * combinano in AND. I valori arrivano già validati dal servizio.
 */
export interface EventFilters {
  badge?: string;
  door?: string;
  area?: number;
  from?: string; // ISO 8601 in UTC, stesso formato di requested_at
  to?: string;
  result?: Decision["result"];
}

/**
 * Legge lo storico applicando i filtri (T14) e, per un responsabile di area,
 * la restrizione alle sue aree (T18). Il testo SQL è fatto solo di pezzi fissi
 * scritti qui; i valori scelti dall'utente vanno sempre nei parametri `?`,
 * mai concatenati nella stringa: così un filtro non può cambiare la query
 * (SQL injection).
 *
 * `managerId` presente = responsabile di area: solo gli eventi dei varchi delle
 * sue aree. Gli eventi con area_id NULL (varco sconosciuto) restano fuori,
 * perché `NULL IN (...)` non è mai vero. Il filtro per area di un responsabile
 * si somma alla restrizione: un'area non sua dà una lista vuota, non un errore.
 */
export function find(filters: EventFilters = {}, managerId?: number): AccessEvent[] {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (managerId !== undefined) {
    where.push("area_id IN (SELECT area_id FROM area_managers WHERE operator_id = ?)");
    params.push(managerId);
  }
  if (filters.badge !== undefined) {
    where.push("badge_code = ?");
    params.push(filters.badge);
  }
  if (filters.door !== undefined) {
    where.push("door_code = ?");
    params.push(filters.door);
  }
  if (filters.area !== undefined) {
    where.push("area_id = ?");
    params.push(filters.area);
  }
  // requested_at è sempre scritto con toISOString(): stringhe con lo stesso
  // formato si confrontano correttamente in ordine alfabetico.
  if (filters.from !== undefined) {
    where.push("requested_at >= ?");
    params.push(filters.from);
  }
  if (filters.to !== undefined) {
    where.push("requested_at <= ?");
    params.push(filters.to);
  }
  if (filters.result !== undefined) {
    where.push("result = ?");
    params.push(filters.result);
  }

  const clause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
  return db.prepare(`${SELECT_EVENT} ${clause} ${ORDER}`).all(...params) as unknown as AccessEvent[];
}

export function insert(
  badgeCode: string,
  doorCode: string,
  areaId: number | null,
  requestedAt: Date,
  decision: Decision,
): AccessEvent {
  const created = db
    .prepare(
      `INSERT INTO access_events (badge_code, door_code, area_id, requested_at, result, reason)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(badgeCode, doorCode, areaId, requestedAt.toISOString(), decision.result, decision.reason);
  return db.prepare(`${SELECT_EVENT} WHERE id = ?`).get(created.lastInsertRowid) as unknown as AccessEvent;
}
