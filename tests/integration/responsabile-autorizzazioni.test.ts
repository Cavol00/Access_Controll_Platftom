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
  operators.create("resp.lab", password, "responsabile_area");

  // Due aree con un varco ciascuna e tre badge. Il responsabile ha solo
  // l'area 1 (Laboratorio); l'area 2 (Magazzino) non è sua.
  db.exec(`
    INSERT INTO buildings (id, name) VALUES (1, 'Sede di prova');
    INSERT INTO areas (id, building_id, name) VALUES (1, 1, 'Laboratorio'), (2, 1, 'Magazzino');
    INSERT INTO doors (id, area_id, code) VALUES (1, 1, 'VARCO-LAB'), (2, 2, 'VARCO-MAG');
    INSERT INTO employees (id, name, email) VALUES
      (1, 'Dipendente A', 'a@example.test'), (2, 'Dipendente B', 'b@example.test'), (3, 'Dipendente C', 'c@example.test');
    INSERT INTO badges (id, code, employee_id) VALUES (1, 'BADGE-A', 1), (2, 'BADGE-B', 2), (3, 'BADGE-C', 3);
    INSERT INTO area_managers (operator_id, area_id)
      SELECT id, 1 FROM operators WHERE username = 'resp.lab';
  `);

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;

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

function authorize(body: unknown, token: string) {
  return fetch(baseUrl + "/api/authorizations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

function revoke(id: number, token: string) {
  return fetch(`${baseUrl}/api/authorizations/${id}/revoke`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function access(badge_code: string, door_code: string): Promise<string> {
  const res = await fetch(baseUrl + "/api/access-events", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": "chiave-di-test" },
    body: JSON.stringify({ badge_code, door_code }),
  });
  return (await res.json()).result;
}

function countRows(table: "authorizations" | "authorization_changes"): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}

describe("responsabile di area: autorizzazioni (T19)", () => {
  test("crea un'autorizzazione sulla sua area: 201, accesso concesso, registro con il suo nome", async () => {
    const res = await authorize({ badge_id: 1, area_id: 1 }, tokens["resp.lab"]);
    assert.equal(res.status, 201);
    const created = await res.json();
    assert.equal(created.area_id, 1);
    assert.equal(await access("BADGE-A", "VARCO-LAB"), "ACCESS_GRANTED");
    const change = db
      .prepare("SELECT action, changed_by FROM authorization_changes WHERE authorization_id = ?")
      .get(created.id) as { action: string; changed_by: string };
    assert.deepEqual({ ...change }, { action: "CREATED", changed_by: "resp.lab" });
  });

  test("su un'area non sua riceve 403 e nel database non cambia niente", async () => {
    const authorizationsBefore = countRows("authorizations");
    const changesBefore = countRows("authorization_changes");
    const res = await authorize({ badge_id: 2, area_id: 2 }, tokens["resp.lab"]);
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { error: "puoi gestire le autorizzazioni solo delle tue aree" });
    assert.equal(countRows("authorizations"), authorizationsBefore);
    assert.equal(countRows("authorization_changes"), changesBefore);
    assert.equal(await access("BADGE-B", "VARCO-MAG"), "ACCESS_DENIED");
  });

  test("la revoca di un'autorizzazione della sua area vale dalla richiesta successiva", async () => {
    // L'autorizzazione la crea l'amministratore: il responsabile la revoca
    // perché riguarda la sua area, non perché l'ha creata lui.
    const created = await (await authorize({ badge_id: 3, area_id: 1 }, tokens["admin.prova"])).json();
    assert.equal(await access("BADGE-C", "VARCO-LAB"), "ACCESS_GRANTED");

    const res = await revoke(created.id, tokens["resp.lab"]);
    assert.equal(res.status, 200);
    assert.notEqual((await res.json()).revoked_at, null);
    assert.equal(await access("BADGE-C", "VARCO-LAB"), "ACCESS_DENIED");
  });

  test("non può revocare un'autorizzazione di un'area non sua: 403 e l'accesso resta concesso", async () => {
    const created = await (await authorize({ badge_id: 2, area_id: 2 }, tokens["admin.prova"])).json();
    const res = await revoke(created.id, tokens["resp.lab"]);
    assert.equal(res.status, 403);
    assert.equal(await access("BADGE-B", "VARCO-MAG"), "ACCESS_GRANTED");
  });

  test("l'amministratore sicurezza continua a gestire qualunque area", async () => {
    const res = await authorize({ badge_id: 1, area_id: 2 }, tokens["admin.prova"]);
    assert.equal(res.status, 201);
  });
});
