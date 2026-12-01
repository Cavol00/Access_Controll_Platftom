import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// #93 · criticità di sicurezza corrette (laboratorio 10).
process.env.DB_PATH = ":memory:";
process.env.SIMULATOR_API_KEY = "chiave-di-test-lunga";
process.env.LOGIN_MAX_ATTEMPTS = "3";
process.env.LOGIN_WINDOW_MINUTES = "15";
const PASSWORD = "password-di-prova-123";
let server: Server;
let baseUrl: string;

before(async () => {
  const { app } = await import("../../src/app.js");
  const { hashPassword } = await import("../../src/auth/passwords.js");
  const operators = await import("../../src/repositories/operators.repository.js");
  operators.create("admin.logout", hashPassword(PASSWORD), "admin_sicurezza");
  operators.create("admin.forza", hashPassword(PASSWORD), "admin_sicurezza");
  operators.create("admin.azzera", hashPassword(PASSWORD), "admin_sicurezza");
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

function login(username: string, password: string) {
  return fetch(baseUrl + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}

function storico(token: string) {
  return fetch(baseUrl + "/api/access-events", { headers: { Authorization: `Bearer ${token}` } });
}

function richiestaAccesso(chiave: string) {
  return fetch(baseUrl + "/api/access-events", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": chiave },
    body: JSON.stringify({ badge_code: "BADGE-X", door_code: "VARCO-X" }),
  });
}

describe("Criticità 1 · logout lato server (#93)", () => {
  test("dopo POST /api/auth/logout lo stesso token riceve 401", async () => {
    const { token } = await (await login("admin.logout", PASSWORD)).json();
    assert.equal((await storico(token)).status, 200);

    const res = await fetch(baseUrl + "/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 204);

    const dopo = await storico(token);
    assert.equal(dopo.status, 401);
  });

  test("logout senza token: 401", async () => {
    const res = await fetch(baseUrl + "/api/auth/logout", { method: "POST" });
    assert.equal(res.status, 401);
  });
});

describe("Criticità 2 · limite ai tentativi di login (#93)", () => {
  test("dopo 3 password sbagliate il login risponde 429, anche con la password giusta", async () => {
    for (let i = 0; i < 3; i++) {
      assert.equal((await login("admin.forza", "sbagliata")).status, 401);
    }
    const bloccato = await login("admin.forza", PASSWORD);
    assert.equal(bloccato.status, 429);
    const body = await bloccato.json();
    assert.match(body.error, /troppi tentativi/);
  });

  test("un login riuscito azzera il contatore", async () => {
    for (let i = 0; i < 2; i++) assert.equal((await login("admin.azzera", "sbagliata")).status, 401);
    assert.equal((await login("admin.azzera", PASSWORD)).status, 200);
    for (let i = 0; i < 2; i++) assert.equal((await login("admin.azzera", "sbagliata")).status, 401);
    assert.equal((await login("admin.azzera", PASSWORD)).status, 200);
  });
});

describe("Criticità 3 · chiave del lettore confrontata a tempo costante (#93)", () => {
  test("la chiave giusta passa", async () => {
    assert.equal((await richiestaAccesso("chiave-di-test-lunga")).status, 201);
  });

  test("chiave sbagliata della stessa lunghezza: 401", async () => {
    assert.equal((await richiestaAccesso("chiave-di-test-LUNGA")).status, 401);
  });

  test("chiave di lunghezza diversa (più corta e più lunga): 401", async () => {
    assert.equal((await richiestaAccesso("chiave")).status, 401);
    assert.equal((await richiestaAccesso("chiave-di-test-lunga-e-ancora")).status, 401);
  });

  test("il confronto non dipende dalla lunghezza: keyMatches confronta gli hash", async () => {
    const { keyMatches } = await import("../../src/middleware/simulatorKey.js");
    assert.equal(keyMatches("abc", "abc"), true);
    assert.equal(keyMatches("abc", "abd"), false);
    assert.equal(keyMatches("a", "una-chiave-molto-piu-lunga"), false);
    assert.equal(keyMatches("", "abc"), false);
  });
});
