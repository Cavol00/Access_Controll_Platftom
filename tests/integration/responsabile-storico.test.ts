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

before(async () => {
  const { app } = await import("../../src/app.js");
  db = (await import("../../src/db.js")).db;
  const { hashPassword } = await import("../../src/auth/passwords.js");
  const operators = await import("../../src/repositories/operators.repository.js");
  const password = hashPassword("password-di-prova");
  operators.create("admin.prova", password, "admin_sicurezza");
  operators.create("tecnico.prova", password, "admin_tecnico");
  operators.create("resp.lab", password, "responsabile_area");
  operators.create("resp.senza.aree", password, "responsabile_area");

  // Due aree con un varco ciascuna. Il responsabile del laboratorio ha solo
  // l'area 1; l'altro responsabile non ha aree. L'assegnazione si fa con SQL:
  // un endpoint per assegnare le aree non fa parte della T18.
  db.exec(`
    INSERT INTO buildings (id, name) VALUES (1, 'Sede di prova');
    INSERT INTO areas (id, building_id, name) VALUES (1, 1, 'Laboratorio'), (2, 1, 'Magazzino');
    INSERT INTO doors (id, area_id, code) VALUES (1, 1, 'VARCO-LAB'), (2, 2, 'VARCO-MAG');
    INSERT INTO area_managers (operator_id, area_id)
      SELECT id, 1 FROM operators WHERE username = 'resp.lab';
  `);

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;

  // Eventi veri, passati dalla POST del lettore: due sull'area 1, uno
  // sull'area 2 e uno su un varco sconosciuto (area_id NULL).
  for (const door of ["VARCO-LAB", "VARCO-LAB", "VARCO-MAG", "VARCO-INESISTENTE"]) {
    const res = await fetch(baseUrl + "/api/access-events", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": "chiave-di-test" },
      body: JSON.stringify({ badge_code: "BADGE-QUALSIASI", door_code: door }),
    });
    assert.equal(res.status, 201);
  }

  for (const username of ["admin.prova", "tecnico.prova", "resp.lab", "resp.senza.aree"]) {
    const res = await fetch(baseUrl + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password: "password-di-prova" }),
    });
    tokens[username] = (await res.json()).token;
  }
});

after(() => server.close());

function history(token?: string) {
  return fetch(baseUrl + "/api/access-events", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

describe("responsabile di area (T18)", () => {
  test("vede solo gli eventi delle sue aree: area 1 sì, area 2 no", async () => {
    const res = await history(tokens["resp.lab"]);
    assert.equal(res.status, 200);
    const events = await res.json();
    // Si controllano le aree, non solo quante righe tornano.
    assert.equal(events.length, 2);
    assert.deepEqual(events.map((e: { area_id: number }) => e.area_id), [1, 1]);
    assert.ok(events.every((e: { door_code: string }) => e.door_code === "VARCO-LAB"));
  });

  test("un responsabile senza aree assegnate riceve 200 e una lista vuota", async () => {
    const res = await history(tokens["resp.senza.aree"]);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });

  test("un evento su un varco sconosciuto (area_id vuoto) non arriva al responsabile", async () => {
    const events = await (await history(tokens["resp.lab"])).json();
    assert.ok(!events.some((e: { door_code: string }) => e.door_code === "VARCO-INESISTENTE"));
    assert.ok(!events.some((e: { area_id: number | null }) => e.area_id === null));
  });

  test("l'amministratore sicurezza, con gli stessi dati, vede ancora tutti gli eventi", async () => {
    const res = await history(tokens["admin.prova"]);
    assert.equal(res.status, 200);
    const events = await res.json();
    assert.equal(events.length, 4);
    const aree = events.map((e: { area_id: number | null }) => e.area_id).sort();
    assert.deepEqual(aree, [1, 1, 2, null].sort());
  });

  test("l'amministratore tecnico riceve ancora 403", async () => {
    const res = await history(tokens["tecnico.prova"]);
    assert.equal(res.status, 403);
  });

  test("senza login la risposta è ancora 401", async () => {
    const res = await history();
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: "login richiesto" });
  });
});
