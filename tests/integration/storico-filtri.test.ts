import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { DatabaseSync } from "node:sqlite";

// Database in memoria e chiave finta, come negli altri test.
process.env.DB_PATH = ":memory:";
process.env.SIMULATOR_API_KEY = "chiave-di-test";

let server: Server;
let baseUrl: string;
let db: DatabaseSync;
const tokens: Record<string, string> = {};

interface Event {
  id: number;
  badge_code: string;
  door_code: string;
  area_id: number | null;
  requested_at: string;
  result: string;
}

before(async () => {
  const { app } = await import("../../src/app.js");
  db = (await import("../../src/db.js")).db;
  const { hashPassword } = await import("../../src/auth/passwords.js");
  const operators = await import("../../src/repositories/operators.repository.js");
  const password = hashPassword("password-di-prova");
  operators.create("admin.prova", password, "admin_sicurezza");
  operators.create("resp.lab", password, "responsabile_area");

  // Due aree con un varco ciascuna; BADGE-A è autorizzato solo sull'area 1,
  // BADGE-B non ha autorizzazioni. Il responsabile ha solo l'area 1 (T18).
  db.exec(`
    INSERT INTO buildings (id, name) VALUES (1, 'Sede di prova');
    INSERT INTO areas (id, building_id, name) VALUES (1, 1, 'Laboratorio'), (2, 1, 'Magazzino');
    INSERT INTO doors (id, area_id, code) VALUES (1, 1, 'VARCO-LAB'), (2, 2, 'VARCO-MAG');
    INSERT INTO employees (id, name, email) VALUES (1, 'Dipendente A', 'a@example.test'), (2, 'Dipendente B', 'b@example.test');
    INSERT INTO badges (id, code, employee_id) VALUES (1, 'BADGE-A', 1), (2, 'BADGE-B', 2);
    INSERT INTO authorizations (badge_id, area_id) VALUES (1, 1);
    INSERT INTO area_managers (operator_id, area_id)
      SELECT id, 1 FROM operators WHERE username = 'resp.lab';
  `);

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;

  // Cinque eventi veri, passati dalla POST del lettore, uno al giorno:
  //   1 · BADGE-A     VARCO-LAB 01/11 → concesso (area 1)
  //   2 · BADGE-A     VARCO-MAG 02/11 → negato   (area 2)
  //   3 · BADGE-B     VARCO-LAB 03/11 → negato   (area 1)
  //   4 · SCONOSCIUTO VARCO-MAG 04/11 → negato   (area 2)
  //   5 · BADGE-A     VARCO-LAB 05/11 → concesso (area 1)
  const richieste = [
    ["BADGE-A", "VARCO-LAB", "2026-11-01T08:00:00.000Z"],
    ["BADGE-A", "VARCO-MAG", "2026-11-02T08:00:00.000Z"],
    ["BADGE-B", "VARCO-LAB", "2026-11-03T08:00:00.000Z"],
    ["SCONOSCIUTO", "VARCO-MAG", "2026-11-04T08:00:00.000Z"],
    ["BADGE-A", "VARCO-LAB", "2026-11-05T08:00:00.000Z"],
  ];
  for (const [badge_code, door_code, requested_at] of richieste) {
    const res = await fetch(baseUrl + "/api/access-events", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": "chiave-di-test" },
      body: JSON.stringify({ badge_code, door_code, requested_at }),
    });
    assert.equal(res.status, 201);
  }

  for (const username of ["admin.prova", "resp.lab"]) {
    const res = await fetch(baseUrl + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password: "password-di-prova" }),
    });
    tokens[username] = (await res.json()).token;
  }
});

after(() => server.close());

function history(query: string, username = "admin.prova") {
  return fetch(`${baseUrl}/api/access-events${query}`, {
    headers: { Authorization: `Bearer ${tokens[username]}` },
  });
}

/** Chiama lo storico, controlla il 200 e restituisce i giorni degli eventi (01..05). */
async function giorni(query: string, username?: string): Promise<{ events: Event[]; days: string[] }> {
  const res = await history(query, username);
  assert.equal(res.status, 200);
  const events = (await res.json()) as Event[];
  // Dal più recente al più vecchio, come lo storico senza filtri.
  return { events, days: events.map((e) => e.requested_at.slice(8, 10)) };
}

describe("storico con filtri (T14)", () => {
  test("senza filtri restituisce ancora tutto lo storico, dal più recente", async () => {
    const { days } = await giorni("");
    assert.deepEqual(days, ["05", "04", "03", "02", "01"]);
  });

  test("badge: solo gli eventi di quel badge", async () => {
    const { events, days } = await giorni("?badge=BADGE-A");
    assert.deepEqual(days, ["05", "02", "01"]);
    assert.ok(events.every((e) => e.badge_code === "BADGE-A"));
  });

  test("door: solo gli eventi di quel varco", async () => {
    const { events, days } = await giorni("?door=VARCO-MAG");
    assert.deepEqual(days, ["04", "02"]);
    assert.ok(events.every((e) => e.door_code === "VARCO-MAG"));
  });

  test("area: solo gli eventi dei varchi di quell'area", async () => {
    const { events, days } = await giorni("?area=2");
    assert.deepEqual(days, ["04", "02"]);
    assert.ok(events.every((e) => e.area_id === 2));
  });

  test("from e to: solo gli eventi nel periodo, estremi compresi", async () => {
    const { days } = await giorni("?from=2026-11-02T08:00:00Z&to=2026-11-03T08:00:00Z");
    assert.deepEqual(days, ["03", "02"]);
  });


  test("to con la sola data comprende tutto quel giorno (UTC)", async () => {
    // Prima della correzione `to=2026-11-03` valeva 2026-11-03T00:00Z e
    // l'evento delle 08:00 del 03/11 restava fuori.
    const { days } = await giorni("?from=2026-11-02&to=2026-11-03");
    assert.deepEqual(days, ["03", "02"]);
  });

  test("solo from o solo to: periodo aperto da un lato", async () => {
    assert.deepEqual((await giorni("?from=2026-11-04T00:00:00Z")).days, ["05", "04"]);
    assert.deepEqual((await giorni("?to=2026-11-01T23:59:59Z")).days, ["01"]);
  });

  test("result=ACCESS_DENIED: tornano solo i negati", async () => {
    const { events, days } = await giorni("?result=ACCESS_DENIED");
    assert.deepEqual(days, ["04", "03", "02"]);
    assert.ok(events.every((e) => e.result === "ACCESS_DENIED"));
  });

  test("result=ACCESS_GRANTED: tornano solo i concessi", async () => {
    const { events, days } = await giorni("?result=ACCESS_GRANTED");
    assert.deepEqual(days, ["05", "01"]);
    assert.ok(events.every((e) => e.result === "ACCESS_GRANTED"));
  });

  test("i filtri si combinano: badge A negato è solo l'evento del 02/11", async () => {
    const { events } = await giorni("?badge=BADGE-A&result=ACCESS_DENIED");
    assert.equal(events.length, 1);
    assert.equal(events[0].door_code, "VARCO-MAG");
    assert.equal(events[0].result, "ACCESS_DENIED");
  });

  test("un filtro senza corrispondenze dà 200 e una lista vuota", async () => {
    assert.deepEqual((await giorni("?badge=BADGE-NESSUNO")).events, []);
  });

  test("un valore con SQL dentro è trattato come testo, non come query", async () => {
    const injection = encodeURIComponent("' OR '1'='1");
    assert.deepEqual((await giorni(`?badge=${injection}`)).events, []);
  });
});

describe("filtri e responsabile di area (T14 + T18)", () => {
  test("il responsabile filtra solo dentro le sue aree: negati dell'area 1", async () => {
    const { events, days } = await giorni("?result=ACCESS_DENIED", "resp.lab");
    assert.deepEqual(days, ["03"]);
    assert.ok(events.every((e) => e.area_id === 1));
  });

  test("il responsabile che filtra un'area non sua riceve una lista vuota", async () => {
    assert.deepEqual((await giorni("?area=2", "resp.lab")).events, []);
    assert.deepEqual((await giorni("?door=VARCO-MAG", "resp.lab")).events, []);
  });
});

describe("filtri non validi (T14): 400 con un messaggio chiaro", () => {
  const casi: [string, string, RegExp][] = [
    ["data non valida", "?from=ieri", /from deve essere una data ISO 8601/],
    ["to non valida", "?to=2026-13-45", /to deve essere una data ISO 8601/],
    ["periodo al contrario", "?from=2026-11-05T00:00:00Z&to=2026-11-01T00:00:00Z", /from deve essere precedente a to/],
    ["esito inventato", "?result=NEGATO", /result deve essere ACCESS_GRANTED o ACCESS_DENIED/],
    ["area non numerica", "?area=magazzino", /area deve essere un id numerico positivo/],
    ["filtro sconosciuto (errore di battitura)", "?resul=ACCESS_DENIED", /filtro sconosciuto: resul/],
    ["filtro ripetuto", "?badge=BADGE-A&badge=BADGE-B", /il filtro badge deve avere un solo valore/],
    ["filtro vuoto", "?door=", /il filtro door deve avere un solo valore non vuoto/],
  ];
  for (const [nome, query, messaggio] of casi) {
    test(nome, async () => {
      const res = await history(query);
      assert.equal(res.status, 400);
      assert.match((await res.json()).error, messaggio);
    });
  }

  test("senza login i filtri non servono: 401", async () => {
    const res = await fetch(`${baseUrl}/api/access-events?result=ACCESS_DENIED`);
    assert.equal(res.status, 401);
  });
});
