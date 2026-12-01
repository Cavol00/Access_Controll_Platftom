import { db } from "../db.js";

/**
 * Repository delle aree di competenza dei responsabili (T18, T19): dice se
 * un operatore è responsabile di un'area. L'assegnazione delle aree per ora
 * si fa con SQL (test e dati di prova).
 */
export function managesArea(operatorId: number, areaId: number): boolean {
  return (
    db.prepare("SELECT 1 FROM area_managers WHERE operator_id = ? AND area_id = ?").get(operatorId, areaId) !==
    undefined
  );
}
