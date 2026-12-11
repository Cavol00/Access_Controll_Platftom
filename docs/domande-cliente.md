# Domande al cliente — Access Control Platform / Aurea Precision Components S.p.A.

| | |
|---|---|
| **Team** | LA PICCIONAIA — Dario D'Alessandro, Nicolò Florean, Gianmarco Tonelli |
| **Cliente** | Aurea Precision Components S.p.A. |
| **Data** | 18/11/2026 (domande del 23/09/2026) |

## Domande risolte dal cliente

| # | Domanda | Risposta del cliente (23/09/2026) | Cosa è cambiato nel progetto |
|---|---|---|---|
| 1 | "Rapida e prevedibile" per la valutazione di una richiesta di accesso: qual è la soglia di tempo concreta accettabile? | **5 secondi** | RNF1 riporta la soglia; la verificano i test di `tests/integration/tempi.test.ts` (T16), anche con 50 richieste insieme; il simulatore smette di aspettare dopo 5 secondi e lascia il varco chiuso (T11) |
| 3 | Un utente può avere più badge attivi contemporaneamente? Un badge può essere condiviso da più utenti? | **No, un badge per dipendente** | `badges.employee_id` è `UNIQUE` in `schema.sql`: ogni dipendente ha un solo badge e ogni badge un solo dipendente; in `dati_db_test.sql` ogni dipendente ha il suo badge |
| 4 | Un'area può avere più varchi, e un varco può dare accesso a più aree contemporaneamente? | **Un badge può aprire più aree, se configurato così** — la flessibilità richiesta sta nell'autorizzazione badge↔area, non nel varco | Il modello varco↔area resta com'è: un varco appartiene a una sola area, un'area può avere più varchi (in `dati_db_test.sql` il Laboratorio ha `VARCO-LAB-01` e `VARCO-LAB-02`). Un badge ha un'autorizzazione per ogni area (`UNIQUE (badge_id, area_id)` in `authorizations`): `BADGE-TEST-001` è autorizzato su Uffici e Laboratorio, come mostrano gli scenari 1 e 2 del simulatore |
| 6 | Un responsabile di area può anche modificare le autorizzazioni della propria area, o solo consultarle? | **Sì: il responsabile di area può consultare *e modificare* le autorizzazioni della propria area di riferimento** | Nuovo requisito RF10 e caso d'uso UC6. **Fatto in T19**: il responsabile crea e revoca le autorizzazioni solo sulle sue aree (403 altrimenti). Risposta originale: da implementare in T19, dopo l'associazione tra responsabile e aree (T18); oggi le autorizzazioni (T12) le crea solo l'amministratore sicurezza |

## Domande ancora aperte

| # | Domanda | Perché è ambigua | Impatto se cambia la risposta |
|---|---|---|---|
| 2 | Se il backend non è raggiungibile o non risponde in tempo a una richiesta del simulatore, il varco deve negare per default (fail-closed) o è previsto un comportamento diverso? | La richiesta non specifica cosa succede in caso di guasto o timeout del sistema di decisione | Cambia la logica del simulatore e il livello di ridondanza richiesto al backend |
| 5 | Cosa si intende esattamente per "tentativo anomalo" da evidenziare (es. ripetuti tentativi falliti nello stesso intervallo, accesso fuori orario, badge segnalato come smarrito)? | La richiesta menziona "tentativi negati o anomali" e l'uso dell'AI per "evidenziare pattern" ma non definisce una regola o soglia | Determina se basta segnalare i tentativi negati o serve una logica di rilevamento pattern più complessa |

## Decisioni prese in attesa di risposta (domande 2 e 5)

| # | Decisione presa | Perché |
|---|---|---|
| 2 | Comportamento fail-closed: se il backend non risponde entro 5 secondi il simulatore lascia il varco chiuso (implementato nella T11) | Principio di sicurezza prudenziale, coerente col punto 13 della richiesta ("un badge non autorizzato viene respinto") — da confermare col cliente prima di considerarlo definitivo |
| 5 | "Anomalo" non è implementato come regola automatica: nello storico si potranno filtrare i tentativi negati (`ACCESS_DENIED`, T14) | In assenza di una definizione dal cliente, evidenziare tutti i negati è l'unico comportamento che non richiede di indovinare una soglia |
