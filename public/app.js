// Console web: login, storico accessi (#67), configurazione (T15: edifici,
// aree, varchi, dipendenti e badge), autorizzazioni e filtri sullo storico (T20). La pagina è servita dal backend stesso,
// quindi le fetch usano percorsi relativi (stessa origine, niente CORS).
//
// Regola: nella console non c'è nessuna regola di autorizzazione. Ogni vista è
// raggiungibile da chi ha fatto il login; se il ruolo non è ammesso è il
// backend a rispondere 403, e la console mostra il suo messaggio.

// Il token del login resta solo in questa variabile: ricaricando la pagina
// si perde e bisogna rifare il login. Non va scritto nel codice né salvato.
let token = null;

const $ = (id) => document.getElementById(id);

function mostraMessaggio(testo) {
  $("conferma").hidden = true;
  $("messaggio").textContent = testo;
  $("messaggio").hidden = false;
}

function mostraConferma(testo) {
  $("messaggio").hidden = true;
  $("conferma").textContent = testo;
  $("conferma").hidden = false;
}

function nascondiMessaggi() {
  $("messaggio").hidden = true;
  $("conferma").hidden = true;
}

function mostraLogin() {
  token = null;
  // I filtri dello storico non passano all'operatore successivo.
  $("form-filtri").reset();
  $("vista-console").hidden = true;
  $("vista-login").hidden = false;
  $("password").value = "";
}

// Legge il campo "error" che il backend manda con ogni errore. Se il corpo non
// è JSON (per esempio un proxy che risponde HTML) usa il testo di riserva.
async function erroreDalServer(res, riserva) {
  try {
    const body = await res.json();
    return body.error ?? riserva;
  } catch {
    return riserva;
  }
}

/**
 * Chiamata all'API con il token. Restituisce il corpo JSON se la risposta è
 * ok, altrimenti mostra il messaggio del backend e restituisce null.
 * Un 401 vuol dire sessione scaduta: si torna al login.
 */
async function api(metodo, percorso, corpo) {
  const opzioni = { method: metodo, headers: { Authorization: `Bearer ${token}` } };
  if (corpo !== undefined) {
    opzioni.headers["Content-Type"] = "application/json";
    opzioni.body = JSON.stringify(corpo);
  }
  let res;
  try {
    res = await fetch(percorso, opzioni);
  } catch {
    mostraMessaggio("Server non raggiungibile.");
    return null;
  }
  if (res.status === 401) {
    mostraLogin();
    mostraMessaggio("Sessione scaduta o non valida: rifai il login.");
    return null;
  }
  if (!res.ok) {
    mostraMessaggio(await erroreDalServer(res, `Errore ${res.status}`));
    return null;
  }
  return res.status === 204 ? {} : res.json();
}

async function login(username, password) {
  let res;
  try {
    res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    mostraMessaggio("Server non raggiungibile.");
    return;
  }
  // Prima si controlla res.ok, solo dopo si legge il corpo come risultato.
  if (!res.ok) {
    mostraMessaggio(await erroreDalServer(res, "Login non riuscito."));
    return;
  }
  const sessione = await res.json();
  token = sessione.token;
  nascondiMessaggi();
  $("operatore").textContent = `${sessione.username} (${sessione.role})`;
  $("vista-login").hidden = true;
  $("vista-console").hidden = false;
  await apriVista("storico");
}

// ---- Tabelle -------------------------------------------------------------

/**
 * Riempie una tabella. `celle(riga)` restituisce i testi delle celle;
 * `azioni(riga)` restituisce i pulsanti dell'ultima colonna. Sempre
 * textContent, mai innerHTML: un nome con dentro dell'HTML resta testo.
 */
function riempiTabella(idCorpo, righe, celle, azioni, classe) {
  const corpo = $(idCorpo);
  corpo.replaceChildren();
  for (const riga of righe) {
    const tr = document.createElement("tr");
    if (classe) tr.className = classe(riga);
    for (const testo of celle(riga)) {
      const td = document.createElement("td");
      td.textContent = testo ?? "";
      tr.append(td);
    }
    if (azioni) {
      const td = document.createElement("td");
      for (const p of azioni(riga)) td.append(p);
      tr.append(td);
    }
    corpo.append(tr);
  }
}

function pulsante(testo, azione) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = testo;
  b.addEventListener("click", azione);
  return b;
}

function riempiScelta(idSelect, voci, etichetta) {
  const select = $(idSelect);
  select.replaceChildren();
  for (const voce of voci) {
    const opzione = document.createElement("option");
    opzione.value = String(voce.id);
    opzione.textContent = etichetta(voce);
    select.append(opzione);
  }
}

/** Elimina una risorsa e, se il backend risponde ok, ricarica la vista. */
async function elimina(percorso, descrizione, ricarica) {
  if (!confirm(`Eliminare ${descrizione}?`)) return;
  if ((await api("DELETE", percorso)) !== null) {
    mostraConferma(`Eliminato: ${descrizione}.`);
    await ricarica();
  }
}

// ---- Storico ---------------------------------------------------------------

/**
 * Costruisce la query string dei filtri (T14) con i soli campi compilati: il
 * backend rifiuta i filtri vuoti con 400. URLSearchParams codifica i valori,
 * così un badge con caratteri speciali arriva intatto.
 */
function queryFiltri() {
  const parametri = new URLSearchParams();
  for (const [nome, valore] of new FormData($("form-filtri"))) {
    if (String(valore).trim() !== "") parametri.set(nome, String(valore).trim());
  }
  const testo = parametri.toString();
  return testo ? `?${testo}` : "";
}

async function caricaStorico() {
  // Un responsabile di area riceve solo gli eventi delle sue aree: lo decide il
  // backend (T18), la console mostra quello che arriva.
  const eventi = await api("GET", `/api/access-events${queryFiltri()}`);
  if (eventi === null) {
    $("tabella-storico").hidden = true;
    $("storico-vuoto").hidden = true;
    return;
  }
  mostraStorico(eventi);
}

function mostraStorico(eventi) {
  riempiTabella(
    "righe-storico",
    eventi,
    (e) => [
      new Date(e.requested_at).toLocaleString("it-IT"),
      e.badge_code,
      e.door_code,
      e.result === "ACCESS_GRANTED" ? "Concesso" : "Negato",
      e.reason,
    ],
    null,
    // Negati e concessi si distinguono a colpo d'occhio (voce 8 del backlog).
    (e) => (e.result === "ACCESS_GRANTED" ? "concesso" : "negato"),
  );
  for (const tr of $("righe-storico").children) tr.children[3].className = "esito";
  $("tabella-storico").hidden = eventi.length === 0;
  $("storico-vuoto").hidden = eventi.length !== 0;
}

// ---- Edifici, aree, varchi (API della T08) --------------------------------

async function caricaEdifici() {
  const edifici = await api("GET", "/api/buildings");
  if (edifici === null) return;
  riempiTabella("righe-edifici", edifici, (b) => [b.id, b.name, b.address], (b) => [
    pulsante("Elimina", () => elimina(`/api/buildings/${b.id}`, `l'edificio ${b.name}`, caricaEdifici)),
  ]);
}

async function caricaAree() {
  const edifici = await api("GET", "/api/buildings");
  if (edifici === null) return;
  const aree = await api("GET", "/api/areas");
  if (aree === null) return;
  const nomeEdificio = new Map(edifici.map((b) => [b.id, b.name]));
  riempiScelta("scelta-edificio", edifici, (b) => b.name);
  riempiTabella("righe-aree", aree, (a) => [a.id, nomeEdificio.get(a.building_id) ?? a.building_id, a.name], (a) => [
    pulsante("Elimina", () => elimina(`/api/areas/${a.id}`, `l'area ${a.name}`, caricaAree)),
  ]);
}

async function caricaVarchi() {
  const aree = await api("GET", "/api/areas");
  if (aree === null) return;
  const varchi = await api("GET", "/api/doors");
  if (varchi === null) return;
  const nomeArea = new Map(aree.map((a) => [a.id, a.name]));
  riempiScelta("scelta-area", aree, (a) => a.name);
  riempiTabella("righe-varchi", varchi, (d) => [d.id, nomeArea.get(d.area_id) ?? d.area_id, d.code], (d) => [
    pulsante("Elimina", () => elimina(`/api/doors/${d.id}`, `il varco ${d.code}`, caricaVarchi)),
  ]);
}

// ---- Dipendenti e badge (API della T09) -----------------------------------

async function caricaDipendenti() {
  const dipendenti = await api("GET", "/api/employees");
  if (dipendenti === null) return;
  // Nella scelta di "Assegna badge" compaiono tutti: se il dipendente ha già
  // un badge è il backend a rispondere 409, e la console mostra il messaggio.
  riempiScelta("scelta-dipendente", dipendenti, (e) => e.name);
  riempiTabella(
    "righe-dipendenti",
    dipendenti,
    (e) => [e.id, e.name, e.email, e.badge?.code ?? "—", e.badge ? (e.badge.active ? "attivo" : "disattivato") : ""],
    (e) => (e.badge && e.badge.active ? [pulsante("Disattiva badge", () => disattivaBadge(e.badge))] : []),
    (e) => (e.badge && !e.badge.active ? "disattivo" : ""),
  );
}

async function disattivaBadge(badge) {
  if (!confirm(`Disattivare il badge ${badge.code}?`)) return;
  if ((await api("POST", `/api/badges/${badge.id}/deactivate`)) !== null) {
    mostraConferma(`Badge ${badge.code} disattivato.`);
    await caricaDipendenti();
  }
}

// ---- Autorizzazioni (API della T12, T13 e T19) -----------------------------

/** GET senza messaggi d'errore: serve solo per i suggerimenti dei campi. */
async function leggiSeConsentito(percorso) {
  try {
    const res = await fetch(percorso, { headers: { Authorization: `Bearer ${token}` } });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

function riempiSuggerimenti(idDatalist, voci, etichetta) {
  const lista = $(idDatalist);
  lista.replaceChildren();
  for (const voce of voci ?? []) {
    const opzione = document.createElement("option");
    opzione.value = String(voce.id);
    opzione.label = etichetta(voce);
    lista.append(opzione);
  }
}

async function caricaAutorizzazioni() {
  // Suggerimenti per i campi: se il ruolo non può leggere gli elenchi, il
  // backend risponde 403 e i campi restano senza suggerimenti.
  const dipendenti = await leggiSeConsentito("/api/employees");
  const aree = await leggiSeConsentito("/api/areas");
  const badge = (dipendenti ?? []).filter((e) => e.badge).map((e) => ({ ...e.badge, nome: e.name }));
  riempiSuggerimenti("elenco-badge", badge, (b) => `${b.code} · ${b.nome}`);
  riempiSuggerimenti("elenco-aree", aree, (a) => a.name);

  const codiceBadge = new Map(badge.map((b) => [b.id, b.code]));
  const nomeArea = new Map((aree ?? []).map((a) => [a.id, a.name]));
  const elenco = await api("GET", "/api/authorizations");
  if (elenco === null) {
    $("righe-autorizzazioni").replaceChildren();
    return;
  }
  const data = (iso) => (iso ? new Date(iso).toLocaleDateString("it-IT") : "—");
  riempiTabella(
    "righe-autorizzazioni",
    elenco,
    (a) => [a.id, codiceBadge.get(a.badge_id) ?? a.badge_id, nomeArea.get(a.area_id) ?? a.area_id,
      data(a.valid_from), data(a.valid_to), a.revoked_at ? `revocata il ${data(a.revoked_at)}` : "attiva"],
    (a) => (a.revoked_at ? [] : [pulsante("Revoca", () => revoca(a.id))]),
    (a) => (a.revoked_at ? "disattivo" : ""),
  );
}

async function revoca(id) {
  if (!confirm(`Revocare l'autorizzazione ${id}?`)) return;
  if ((await api("POST", `/api/authorizations/${id}/revoke`)) !== null) {
    await caricaAutorizzazioni();
    mostraConferma(`Autorizzazione ${id} revocata: vale dalla prossima richiesta di accesso.`);
  }
}

// ---- Form di creazione -----------------------------------------------------

/**
 * Collega un form a una POST. `corpo(dati)` costruisce il JSON dai campi.
 * Gli id scelti nelle tendine diventano numeri: il backend li vuole interi.
 */
function collegaForm(idForm, percorso, corpo, ricarica, conferma) {
  $(idForm).addEventListener("submit", async (evento) => {
    evento.preventDefault(); // senza, il browser ricaricherebbe la pagina
    const form = evento.target;
    const dati = Object.fromEntries(new FormData(form));
    const url = typeof percorso === "function" ? percorso(dati) : percorso;
    if ((await api("POST", url, corpo(dati))) !== null) {
      form.reset();
      await ricarica();
      mostraConferma(conferma);
    }
  });
}

collegaForm("form-edificio", "/api/buildings",
  (d) => ({ name: d.name, ...(d.address ? { address: d.address } : {}) }), caricaEdifici, "Edificio creato.");
collegaForm("form-area", "/api/areas",
  (d) => ({ building_id: Number(d.building_id), name: d.name }), caricaAree, "Area creata.");
collegaForm("form-varco", "/api/doors",
  (d) => ({ area_id: Number(d.area_id), code: d.code }), caricaVarchi, "Varco creato.");
collegaForm("form-dipendente", "/api/employees",
  (d) => ({ name: d.name, email: d.email, ...(d.badge_code ? { badge_code: d.badge_code } : {}) }),
  caricaDipendenti, "Dipendente creato.");
collegaForm("form-autorizzazione", "/api/authorizations",
  (d) => ({
    badge_id: Number(d.badge_id),
    area_id: Number(d.area_id),
    ...(d.valid_from ? { valid_from: d.valid_from } : {}),
    ...(d.valid_to ? { valid_to: d.valid_to } : {}),
  }),
  caricaAutorizzazioni, "Autorizzazione creata.");
collegaForm("form-revoca", (d) => `/api/authorizations/${d.id}/revoke`,
  () => undefined, caricaAutorizzazioni, "Autorizzazione revocata: vale dalla prossima richiesta di accesso.");
collegaForm("form-badge", (d) => `/api/employees/${d.employee_id}/badge`,
  (d) => ({ code: d.code }), caricaDipendenti, "Badge assegnato.");

// ---- Navigazione -----------------------------------------------------------

const viste = {
  storico: caricaStorico,
  edifici: caricaEdifici,
  aree: caricaAree,
  varchi: caricaVarchi,
  dipendenti: caricaDipendenti,
  autorizzazioni: caricaAutorizzazioni,
};

async function apriVista(nome) {
  nascondiMessaggi();
  for (const sezione of document.querySelectorAll(".vista")) sezione.hidden = sezione.id !== `vista-${nome}`;
  for (const b of document.querySelectorAll(".schede button")) b.classList.toggle("attiva", b.dataset.vista === nome);
  await viste[nome]();
}

for (const b of document.querySelectorAll(".schede button")) {
  b.addEventListener("click", () => apriVista(b.dataset.vista));
}

$("form-login").addEventListener("submit", (evento) => {
  evento.preventDefault();
  login($("username").value.trim(), $("password").value);
});
$("aggiorna").addEventListener("click", caricaStorico);
$("form-filtri").addEventListener("submit", (evento) => {
  evento.preventDefault();
  caricaStorico();
});
$("azzera-filtri").addEventListener("click", () => {
  $("form-filtri").reset();
  caricaStorico();
});
$("logout").addEventListener("click", async () => {
  // Il server cancella la sessione (#93): anche se qualcuno avesse copiato il
  // token, dopo "Esci" non vale più. Se il server non risponde si esce lo stesso.
  try {
    await fetch("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    // server non raggiungibile: la pagina dimentica comunque il token
  }
  mostraLogin();
  nascondiMessaggi();
});
