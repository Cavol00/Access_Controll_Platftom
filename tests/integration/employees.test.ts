import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// Database in memoria e chiave finta, come negli altri test.
process.env.DB_PATH = ":memory:";
process.env.SIMULATOR_API_KEY = "chiave-di-test";

let server: Server;
let baseUrl: string;
let adminToken: string;
let tecnicoToken: string;

before(async () => {
  const { app } = await import("../../src/app.js");
  const { hashPassword } = await import("../../src/auth/passwords.js");
  const operators = await import("../../src/repositories/operators.repository.js");
  operators.create("admin.prova", hashPassword("password-di-prova"), "admin_sicurezza");
  operators.create("tecnico.prova", hashPassword("password-di-prova"), "admin_tecnico");

  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  adminToken = await loginAs("admin.prova");
  tecnicoToken = await loginAs("tecnico.prova");
});

after(() => {
  server.close();
});

async function loginAs(username: string): Promise<string> {
  const res = await fetch(baseUrl + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: "password-di-prova" }),
  });
  return (await res.json()).token;
}

function call(method: string, path: string, body?: unknown, token: string = adminToken) {
  return fetch(baseUrl + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Una richiesta di accesso come la manda il lettore di badge. */
async function accessRequest(badgeCode: string, doorCode: string) {
  const res = await fetch(baseUrl + "/api/access-events", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": "chiave-di-test" },
    body: JSON.stringify({ badge_code: badgeCode, door_code: doorCode }),
  });
  return res.json();
}

describe("dipendenti e badge (T09)", () => {
  let mario: { id: number; badge: { id: number; code: string } };
  let lucia: { id: number };

  test("un dipendente si crea con il suo badge: 201", async () => {
    const res = await call("POST", "/api/employees", {
      name: "Mario Prova",
      email: "Mario.Prova@example.test",
      badge_code: "BADGE-MARIO",
    });
    assert.equal(res.status, 201);
    mario = await res.json();
    assert.equal(mario.badge.code, "BADGE-MARIO");
    assert.deepEqual(
      { email: (mario as unknown as { email: string }).email, active: (mario.badge as unknown as { active: boolean }).active },
      { email: "mario.prova@example.test", active: true },
    );
  });

  test("un dipendente si crea anche senza badge, e il badge si assegna dopo: 201", async () => {
    const res = await call("POST", "/api/employees", { name: "Lucia Prova", email: "lucia@example.test" });
    assert.equal(res.status, 201);
    lucia = await res.json();
    assert.equal((lucia as unknown as { badge: null }).badge, null);

    const assigned = await call("POST", `/api/employees/${lucia.id}/badge`, { code: "BADGE-LUCIA" });
    assert.equal(assigned.status, 201);
    const badge = await assigned.json();
    assert.deepEqual(badge, { id: badge.id, code: "BADGE-LUCIA", employee_id: lucia.id, active: true });
  });

  test("i dipendenti si elencano con il loro badge", async () => {
    const res = await call("GET", "/api/employees");
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.deepEqual(
      list.map((e: { name: string; badge: { code: string } | null }) => [e.name, e.badge?.code]),
      [["Mario Prova", "BADGE-MARIO"], ["Lucia Prova", "BADGE-LUCIA"]],
    );
  });

  test("un secondo badge per lo stesso dipendente: 409 con un messaggio comprensibile", async () => {
    const res = await call("POST", `/api/employees/${mario.id}/badge`, { code: "BADGE-MARIO-2" });
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), {
      error: "il dipendente ha già il badge BADGE-MARIO: un dipendente può avere un solo badge",
    });
  });

  test("un codice badge già usato da un altro dipendente: 409", async () => {
    const other = await (await call("POST", "/api/employees", { name: "Terzo", email: "terzo@example.test" })).json();
    const res = await call("POST", `/api/employees/${other.id}/badge`, { code: "BADGE-MARIO" });
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { error: "esiste già un badge con questo codice" });
  });

  test("con un codice badge già usato il dipendente non viene creato a metà", async () => {
    const before = (await (await call("GET", "/api/employees")).json()).length;
    const res = await call("POST", "/api/employees", {
      name: "Doppione",
      email: "doppione@example.test",
      badge_code: "BADGE-LUCIA",
    });
    assert.equal(res.status, 409);
    const after = (await (await call("GET", "/api/employees")).json()).length;
    assert.equal(after, before);
  });

  test("una email già usata: 409", async () => {
    const res = await call("POST", "/api/employees", { name: "Altro Mario", email: "mario.prova@example.test" });
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { error: "esiste già un dipendente con questa email" });
  });

  test("dati non validi: 400", async () => {
    const casi = [
      [{ email: "senza.nome@example.test" }, "name è obbligatorio"],
      [{ name: "Senza email" }, "email è obbligatorio"],
      [{ name: "Email strana", email: "non-una-email" }, "email non valida"],
      [{ name: "Badge vuoto", email: "vuoto@example.test", badge_code: "  " }, "badge_code è obbligatorio"],
    ] as const;
    for (const [body, error] of casi) {
      const res = await call("POST", "/api/employees", body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.deepEqual(await res.json(), { error });
    }
    const senzaCodice = await call("POST", `/api/employees/${lucia.id}/badge`, {});
    assert.equal(senzaCodice.status, 400);
  });

  test("badge a un dipendente che non esiste: 404", async () => {
    const res = await call("POST", "/api/employees/999/badge", { code: "BADGE-ORFANO" });
    assert.equal(res.status, 404);
  });

  test("un badge si disattiva, e la richiesta di accesso successiva viene negata", async () => {
    // Area, varco e autorizzazione per Mario: prima della disattivazione entra.
    const building = await (await call("POST", "/api/buildings", { name: "Sede T09" })).json();
    const area = await (await call("POST", "/api/areas", { building_id: building.id, name: "Ufficio" })).json();
    await call("POST", "/api/doors", { area_id: area.id, code: "VARCO-T09" });
    const auth = await call("POST", "/api/authorizations", { badge_id: mario.badge.id, area_id: area.id });
    assert.equal(auth.status, 201);
    assert.equal((await accessRequest("BADGE-MARIO", "VARCO-T09")).result, "ACCESS_GRANTED");

    const res = await call("POST", `/api/badges/${mario.badge.id}/deactivate`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).active, false);

    const event = await accessRequest("BADGE-MARIO", "VARCO-T09");
    assert.deepEqual([event.result, event.reason], ["ACCESS_DENIED", "badge disattivato"]);
  });

  test("disattivare un badge che non esiste: 404", async () => {
    const res = await call("POST", "/api/badges/999/deactivate");
    assert.equal(res.status, 404);
  });
});

describe("protezione per ruolo (T09)", () => {
  test("senza login: 401", async () => {
    const res = await fetch(baseUrl + "/api/employees");
    assert.equal(res.status, 401);
  });

  test("con un ruolo non ammesso (admin_tecnico): 403", async () => {
    const res = await call("POST", "/api/employees", { name: "Non permesso", email: "np@example.test" }, tecnicoToken);
    assert.equal(res.status, 403);
  });
});
