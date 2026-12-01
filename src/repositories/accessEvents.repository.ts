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

export function findAll(): AccessEvent[] {
  return db.prepare(`${SELECT_EVENT} ${ORDER}`).all() as unknown as AccessEvent[];
}

/**
 * Solo gli eventi delle aree assegnate all'operatore (T18). Il filtro sta
 * nella query, non nel client: anche chiamando l'API a mano il responsabile
 * non riceve le righe delle altre aree. Gli eventi con area_id NULL (varco
 * sconosciuto) restano fuori, perché `NULL IN (...)` non è mai vero.
 */
export function findByManager(operatorId: number): AccessEvent[] {
  return db
    .prepare(
      `${SELECT_EVENT}
       WHERE area_id IN (SELECT area_id FROM area_managers WHERE operator_id = ?)
       ${ORDER}`,
    )
    .all(operatorId) as unknown as AccessEvent[];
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
