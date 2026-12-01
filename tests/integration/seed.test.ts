import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// Database in memoria: i dati di test si caricano qui e spariscono a fine test.
process.env.DB_PATH = ":memory:";
process.env.SIMULATOR_API_KEY = "chiave-di-test";
let server: Server;
let baseUrl: string;
let seed: typeof import("../../src/seed/testData.js");

before(async () => {
  seed = await import("../../src/seed/testData.js");
  seed.seedTestData();
  const { app } = await import("../../src/app.js");
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

async function login(username: string, password: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  assert.equal(res.status, 200, `login di ${username}`);
  return ((await res.json()) as { token: string }).token;
}

describe("Dati di test (T21)", () => {
  test("ogni operatore di prova entra con il suo ruolo", async () => {
    for (const op of seed.OPERATORI_DI_PROVA) await login(op.username, op.password);
  });

  test("gli scenari del simulatore, con i dati di test, danno gli esiti attesi: sia concessi sia negati", async () => {
    const scenari = JSON.parse(readFileSync("simulator/scenari.json", "utf8")) as {
      badge_code: string; door_code: string; requested_at: string; atteso: string;
    }[];
    const esiti: string[] = [];
    for (const s of scenari) {
      const res = await fetch(`${baseUrl}/api/access-events`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": "chiave-di-test" },
        body: JSON.stringify({ badge_code: s.badge_code, door_code: s.door_code, requested_at: s.requested_at }),
      });
      const body = (await res.json()) as { result: string };
      assert.equal(body.result, s.atteso, `${s.badge_code} su ${s.door_code}`);
      esiti.push(body.result);
    }
    assert.ok(esiti.includes("ACCESS_GRANTED") && esiti.includes("ACCESS_DENIED"));
  });

  test("il responsabile di prova vede solo lo storico delle sue aree", async () => {
    const token = await login("resp.sedenord", "prova-responsabile-1");
    const res = await fetch(`${baseUrl}/api/access-events`, { headers: { Authorization: `Bearer ${token}` } });
    const eventi = (await res.json()) as { area_id: number }[];
    assert.ok(eventi.length > 0);
    assert.ok(eventi.every((e) => e.area_id === 1 || e.area_id === 2));
  });

  test("su un database che contiene già dati il caricamento si rifiuta, senza doppioni", () => {
    assert.throws(() => seed.seedTestData(), /contiene già dei dati/);
  });
});
