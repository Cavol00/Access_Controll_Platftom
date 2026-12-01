import { db } from "../db.js";

/**
 * Repository di dipendenti e badge (T09). È l'unico punto che conosce l'SQL
 * delle tabelle employees e badges in scrittura; il motore di decisione le
 * legge da accessRules.repository.ts.
 */

export interface Badge {
  id: number;
  code: string;
  employee_id: number;
  active: boolean;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  active: boolean;
  /** Il badge del dipendente, o null se non ne ha ancora uno. */
  badge: Badge | null;
}

interface EmployeeRow {
  id: number;
  name: string;
  email: string;
  active: number;
  badge_id: number | null;
  badge_code: string | null;
  badge_active: number | null;
}

// Nel database active è 0/1 (SQLite non ha un tipo booleano): verso l'API
// diventa true/false.
const SELECT_EMPLOYEE = `
  SELECT e.id, e.name, e.email, e.active,
         b.id AS badge_id, b.code AS badge_code, b.active AS badge_active
  FROM employees e LEFT JOIN badges b ON b.employee_id = e.id`;

function toEmployee(row: EmployeeRow): Employee {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    active: row.active === 1,
    badge:
      row.badge_id === null
        ? null
        : { id: row.badge_id, code: row.badge_code as string, employee_id: row.id, active: row.badge_active === 1 },
  };
}

export function listEmployees(): Employee[] {
  const rows = db.prepare(`${SELECT_EMPLOYEE} ORDER BY e.id`).all() as unknown as EmployeeRow[];
  return rows.map(toEmployee);
}

export function findEmployee(id: number): Employee | undefined {
  const row = db.prepare(`${SELECT_EMPLOYEE} WHERE e.id = ?`).get(id) as unknown as EmployeeRow | undefined;
  return row ? toEmployee(row) : undefined;
}

export function emailExists(email: string): boolean {
  return db.prepare("SELECT 1 FROM employees WHERE email = ?").get(email) !== undefined;
}

export function badgeCodeExists(code: string): boolean {
  return db.prepare("SELECT 1 FROM badges WHERE code = ?").get(code) !== undefined;
}

/**
 * Crea il dipendente e, se c'è, il suo badge nella stessa transazione: o si
 * salvano tutti e due o nessuno, così non resta un dipendente "a metà".
 */
export function createEmployee(name: string, email: string, badgeCode: string | null): Employee {
  db.exec("BEGIN");
  try {
    const created = db.prepare("INSERT INTO employees (name, email) VALUES (?, ?)").run(name, email);
    const id = Number(created.lastInsertRowid);
    if (badgeCode !== null) {
      db.prepare("INSERT INTO badges (code, employee_id) VALUES (?, ?)").run(badgeCode, id);
    }
    db.exec("COMMIT");
    return findEmployee(id) as Employee;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function assignBadge(employeeId: number, code: string): Badge {
  const created = db.prepare("INSERT INTO badges (code, employee_id) VALUES (?, ?)").run(code, employeeId);
  return findBadge(Number(created.lastInsertRowid)) as Badge;
}

export function findBadge(id: number): Badge | undefined {
  const row = db.prepare("SELECT id, code, employee_id, active FROM badges WHERE id = ?").get(id) as
    | { id: number; code: string; employee_id: number; active: number }
    | undefined;
  return row ? { ...row, active: row.active === 1 } : undefined;
}

export function deactivateBadge(id: number): Badge {
  db.prepare("UPDATE badges SET active = 0 WHERE id = ?").run(id);
  return findBadge(id) as Badge;
}
