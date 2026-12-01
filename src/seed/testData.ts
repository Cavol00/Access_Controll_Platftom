import { readFileSync } from "node:fs";
import { db } from "../db.js";
import { hashPassword } from "../auth/passwords.js";
import * as operators from "../repositories/operators.repository.js";
import type { Role } from "../types.js";

/**
 * Dati di test (T21): struttura, dipendenti, badge e autorizzazioni da
 * `dati_db_test.sql`, più un operatore per ogni ruolo e un responsabile di area.
 *
 * Tutto è inventato. Le password qui sotto sono SOLO DI PROVA: sono scritte nel
 * codice apposta, per installare e verificare il sistema, e non vanno mai usate
 * su un database vero.
 */
export const OPERATORI_DI_PROVA: { username: string; password: string; role: Role; aree: number[] }[] = [
  { username: "admin.sicurezza", password: "prova-sicurezza-1", role: "admin_sicurezza", aree: [] },
  { username: "admin.tecnico", password: "prova-tecnico-1", role: "admin_tecnico", aree: [] },
  // Responsabile degli Uffici (area 1) e del Laboratorio (area 2) di Sede Nord.
  { username: "resp.sedenord", password: "prova-responsabile-1", role: "responsabile_area", aree: [1, 2] },
];

/**
 * Popola il database aperto da `db.ts` (quello di DB_PATH). Si rifiuta se il
 * database contiene già degli edifici: così non crea doppioni e non mescola i
 * dati di prova con dati veri. Tutto in una transazione: o entra tutto o niente.
 */
export function seedTestData(sqlPath = "dati_db_test.sql"): void {
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM buildings").get() as { n: number };
  if (n > 0) {
    throw new Error("il database contiene già dei dati: i dati di test vanno caricati su un database vuoto");
  }
  const sql = readFileSync(sqlPath, "utf8");
  db.exec("BEGIN");
  try {
    db.exec(sql);
    const assegna = db.prepare("INSERT INTO area_managers (operator_id, area_id) VALUES (?, ?)");
    for (const op of OPERATORI_DI_PROVA) {
      const id = operators.create(op.username, hashPassword(op.password), op.role);
      for (const area of op.aree) assegna.run(id, area);
    }
    db.exec("COMMIT");
  } catch (errore) {
    db.exec("ROLLBACK");
    throw errore;
  }
}
