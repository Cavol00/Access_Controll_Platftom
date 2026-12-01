PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS badges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  employee_id INTEGER NOT NULL UNIQUE REFERENCES employees(id),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS buildings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  address TEXT
);

CREATE TABLE IF NOT EXISTS areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  building_id INTEGER NOT NULL REFERENCES buildings(id),
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS doors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  area_id INTEGER NOT NULL REFERENCES areas(id),
  code TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS authorizations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  badge_id INTEGER NOT NULL REFERENCES badges(id),
  area_id INTEGER NOT NULL REFERENCES areas(id),
  valid_from TEXT,
  valid_to TEXT,
  revoked_at TEXT,
  UNIQUE (badge_id, area_id)
);

-- Storico dei tentativi di accesso. Badge e varco sono salvati come codici
-- (testo), non come chiavi esterne: anche un badge o un varco sconosciuto deve
-- lasciare una riga, e una chiave esterna lo impedirebbe.
CREATE TABLE IF NOT EXISTS access_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  badge_code TEXT NOT NULL,
  door_code TEXT NOT NULL,
  area_id INTEGER REFERENCES areas(id),
  requested_at TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('ACCESS_GRANTED', 'ACCESS_DENIED')),
  reason TEXT NOT NULL,
  -- Stesso formato di requested_at (Date.toISOString in JS): ISO 8601 in UTC
  -- con la Z, es. 2026-11-18T12:54:34.664Z. CURRENT_TIMESTAMP darebbe
  -- '2026-11-18 12:54:34', senza fuso: un client lo leggerebbe come ora locale.
  recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Lo storico non si modifica e non si cancella, nemmeno con una query scritta
-- a mano: il database stesso rifiuta UPDATE e DELETE.
CREATE TRIGGER IF NOT EXISTS access_events_no_update
BEFORE UPDATE ON access_events
BEGIN
  SELECT RAISE(ABORT, 'lo storico degli accessi non è modificabile');
END;

CREATE TRIGGER IF NOT EXISTS access_events_no_delete
BEFORE DELETE ON access_events
BEGIN
  SELECT RAISE(ABORT, 'lo storico degli accessi non è modificabile');
END;

-- Registro immutabile delle modifiche alle autorizzazioni.
CREATE TABLE IF NOT EXISTS authorization_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  authorization_id INTEGER NOT NULL REFERENCES authorizations(id),
  action TEXT NOT NULL CHECK (action IN ('CREATED', 'REVOKED')),
  changed_by TEXT NOT NULL,
  changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TRIGGER IF NOT EXISTS authorization_changes_no_update
BEFORE UPDATE ON authorization_changes
BEGIN
  SELECT RAISE(ABORT, 'il registro delle modifiche non è modificabile');
END;

CREATE TRIGGER IF NOT EXISTS authorization_changes_no_delete
BEFORE DELETE ON authorization_changes
BEGIN
  SELECT RAISE(ABORT, 'il registro delle modifiche non è modificabile');
END;

-- Operatori della console (T06). La password non è mai salvata in chiaro:
-- password_hash contiene "scrypt$<sale>$<hash>", calcolato da src/auth/passwords.ts.
CREATE TABLE IF NOT EXISTS operators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin_sicurezza', 'admin_tecnico', 'responsabile_area')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

-- Aree di competenza dei responsabili di area (T18, RF7). Una riga per ogni
-- coppia operatore-area: la chiave primaria sulla coppia impedisce di
-- assegnare due volte la stessa area allo stesso operatore, e un operatore
-- può avere più aree (e un'area più responsabili). Un responsabile senza
-- righe qui non ha aree: vede uno storico vuoto, non tutto lo storico.
CREATE TABLE IF NOT EXISTS area_managers (
  operator_id INTEGER NOT NULL REFERENCES operators(id),
  area_id INTEGER NOT NULL REFERENCES areas(id),
  PRIMARY KEY (operator_id, area_id)
);
