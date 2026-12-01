import { spawnSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";

/**
 * config.ts legge le variabili una volta sola, all'import: per provarla con
 * valori diversi la carichiamo in un processo separato, con un ambiente
 * costruito apposta (senza ereditare PORT, DB_PATH... da chi lancia i test).
 */
function caricaConfig(env: Record<string, string>) {
  const risultato = spawnSync(
    process.execPath,
    ["--import", "tsx", "--no-warnings", "-e",
      "const { config } = await import('./src/config.ts'); console.log(JSON.stringify(config));"],
    { env: { PATH: process.env.PATH ?? "", ...env }, encoding: "utf8" }
  );
  return { codice: risultato.status, out: risultato.stdout, err: risultato.stderr };
}

const valide = { DB_PATH: ":memory:", SIMULATOR_API_KEY: "chiave-di-test" };

test("configurazione valida: parte e usa i valori ricevuti", () => {
  const r = caricaConfig({ ...valide, PORT: "3100" });
  assert.equal(r.codice, 0, r.err);
  assert.deepEqual(JSON.parse(r.out), {
    port: 3100,
    dbPath: ":memory:",
    simulatorApiKey: "chiave-di-test",
    loginMaxAttempts: 5,
    loginWindowMinutes: 15,
  });
});

test("PORT assente o vuota vale 3000 (prima una PORT vuota faceva ascoltare su una porta a caso)", () => {
  assert.equal(JSON.parse(caricaConfig(valide).out).port, 3000);
  assert.equal(JSON.parse(caricaConfig({ ...valide, PORT: "" }).out).port, 3000);
});

test("PORT non numerica: si ferma subito con codice 1 e un messaggio chiaro", () => {
  const r = caricaConfig({ ...valide, PORT: "abc" });
  assert.equal(r.codice, 1);
  assert.match(r.err, /PORT vale "abc"/);
});

test("mancano le variabili obbligatorie: le elenca tutte e si ferma con codice 1", () => {
  const r = caricaConfig({});
  assert.equal(r.codice, 1);
  assert.match(r.err, /manca DB_PATH/);
  assert.match(r.err, /manca SIMULATOR_API_KEY/);
});

test("limite dei tentativi di login (#93): configurabile, e un valore non valido ferma l'avvio", () => {
  const r = caricaConfig({ ...valide, LOGIN_MAX_ATTEMPTS: "3", LOGIN_WINDOW_MINUTES: "10" });
  assert.equal(r.codice, 0, r.err);
  const c = JSON.parse(r.out);
  assert.equal(c.loginMaxAttempts, 3);
  assert.equal(c.loginWindowMinutes, 10);

  const sbagliata = caricaConfig({ ...valide, LOGIN_MAX_ATTEMPTS: "0" });
  assert.equal(sbagliata.codice, 1);
  assert.match(sbagliata.err, /LOGIN_MAX_ATTEMPTS vale "0"/);
});
