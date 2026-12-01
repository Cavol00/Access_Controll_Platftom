import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

// Database in memoria, come negli altri test: data/ non viene toccato.
process.env.DB_PATH = ":memory:";
process.env.SIMULATOR_API_KEY = "chiave-di-test";
let server: Server;
let baseUrl: string;

before(async () => {
  const { app } = await import("../../src/app.js");
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

describe("Console web (#67)", () => {
  test("GET / serve la pagina HTML con il form di login", async () => {
    const res = await fetch(baseUrl + "/");
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /text\/html/);
    const html = await res.text();
    assert.match(html, /id="form-login"/);
    assert.match(html, /<script src="app.js">/);
  });

  test("lo script e il foglio di stile della pagina vengono serviti", async () => {
    const js = await fetch(baseUrl + "/app.js");
    assert.equal(js.status, 200);
    assert.match(js.headers.get("content-type") ?? "", /javascript/);
    const css = await fetch(baseUrl + "/style.css");
    assert.equal(css.status, 200);
    assert.match(css.headers.get("content-type") ?? "", /text\/css/);
  });

  test("la pagina non apre lo storico: senza login l'API risponde 401", async () => {
    const res = await fetch(baseUrl + "/api/access-events");
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: "login richiesto" });
  });

  test("i file statici non nascondono il 404 JSON delle rotte inesistenti", async () => {
    const res = await fetch(baseUrl + "/api/non-esiste");
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: "Risorsa non trovata" });
  });
});

describe("Console: configurazione (T15)", () => {
  test("la pagina ha le viste di edifici, aree, varchi e dipendenti", async () => {
    const html = await (await fetch(baseUrl + "/")).text();
    for (const id of ["form-edificio", "form-area", "form-varco", "form-dipendente", "form-badge"]) {
      assert.match(html, new RegExp(`id="${id}"`), `manca il form ${id}`);
    }
  });

  test("nella console non ci sono regole di autorizzazione né innerHTML", async () => {
    const js = await (await fetch(baseUrl + "/app.js")).text();
    // Nessun nome di ruolo nel codice: chi può fare cosa lo decide il backend (403).
    for (const ruolo of ["admin_sicurezza", "admin_tecnico", "responsabile_area"]) {
      assert.ok(!js.includes(ruolo), `app.js non deve citare il ruolo ${ruolo}`);
    }
    // I dati vanno nelle celle con textContent: innerHTML eseguirebbe l'HTML (XSS).
    assert.doesNotMatch(js, /\.innerHTML\s*=/);
  });
});

describe("Console: autorizzazioni e filtri dello storico (T20)", () => {
  test("la pagina ha la vista autorizzazioni e i filtri dello storico", async () => {
    const html = await (await fetch(baseUrl + "/")).text();
    for (const id of ["form-autorizzazione", "form-revoca", "form-filtri", "vista-autorizzazioni"]) {
      assert.match(html, new RegExp(`id="${id}"`), `manca ${id}`);
    }
    // I nomi dei campi dei filtri sono quelli accettati da GET /api/access-events (T14).
    for (const nome of ["badge", "door", "area", "result", "from", "to"]) {
      assert.match(html, new RegExp(`name="${nome}"`), `manca il filtro ${nome}`);
    }
  });
});
