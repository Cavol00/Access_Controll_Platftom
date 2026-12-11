# CONTRIBUTING

| | |
|---|---|
| **Progetto** | Access Control Platform — Aurea Precision Components S.p.A. |
| **Team** | LA PICCIONAIA — Dario D'Alessandro, Nicolò Florean, Gianmarco Tonelli |
| **Data** | 30/09/2026 |
| **Versione** | v0.1 |

Queste regole valgono per **tutti** i membri del team, comprese le persone che
le hanno scritte.
## Branch strategy

```
main        sempre funzionante, nessun commit diretto
feature/    nuova funzionalità
fix/        correzione di un bug
docs/       solo documentazione
```

> Esempi: `feature/valutazione-accesso`, `fix/filtro-storico-periodo`,
> `docs/architecture-v2`.

Un branch vive il tempo di un'attività: nasce da `main` aggiornato, si
sviluppa, si integra con una Pull Request e si chiude (GitHub lo cancella
automaticamente dopo il merge). Non deve durare più di qualche giorno.

```bash
git switch main && git pull
git switch -c feature/nome-attivita
# ... lavoro e commit ...
git push -u origin feature/nome-attivita
gh pr create --base main
```

## Convenzioni di commit

Formato: prefisso + descrizione al presente, che dice il "cosa", non il "come"
(il come si legge nel diff).

```
feat:   nuova funzionalità
fix:    correzione di un bug
docs:   solo documentazione
test:   aggiunta o modifica di test
```

> Esempio: `feat: aggiungi filtro storico accessi per area`

Niente messaggi come "wip", "fix", "cose varie": chi legge la storia tra un
mese deve capire perché quel commit esiste.

## Pull request e review

- **Chi unisce?** Il **revisore**, mai l'autore. Chi ha scritto il codice
  apre la PR e la assegna al revisore; il revisore la legge, la approva **e**
  la unisce. Rotazione: Nicolò rivede Gianmarco, Dario rivede Nicolò,
  Gianmarco rivede Dario.
- **Quante approvazioni servono?** 1, da un membro che non ha scritto il codice
  (la regola è attiva anche su GitHub: `main` non accetta merge senza
  approvazione).
- **Cosa scrive l'autore nella PR?** `Closes #N`, cosa cambia, come si verifica
  (comando e risultato, per esempio "`npm test`: 150 test, 0 falliti").
- **Cosa NON è accettabile in una review?**
  - approvare senza aver letto il diff ("Files changed");
  - approvare con un commento che non dice cosa è stato controllato;
  - bloccare una PR per una preferenza di stile senza motivarla;
  - unire la propria PR.

### Checklist del revisore

Il revisore guarda il diff della PR, non tutto il progetto. Risponde a ogni
voce con sì o no **più un riferimento concreto**: una riga, un test, una riga
di `docs/test-plan.md`. Un commento senza riferimento è un'opinione, non una
revisione.

| Voce | Domanda |
|---|---|
| Correttezza | Fa quello che dice la issue o il caso d'uso? Gestisce i casi negativi della matrice in `docs/test-plan.md`, non solo l'happy path? |
| Leggibilità | Un compagno che non l'ha scritta la capisce in due minuti, senza chiedere a voce? |
| Test | C'è un test per la modifica? Ho lanciato `npm test` sul mio computer e passa tutta la suite? |
| Impatto | Cosa tocca oltre al diff? Un ruolo o un caso che prima funzionava può essersi rotto? |

Esito, una sola casella: **approvata** / **approvata con commenti minori** /
**richieste modifiche**.

Il commento di approvazione riporta le quattro voci. Esempio:

> Correttezza: sì, copre il badge revocato (riga 8 del test plan).
> Leggibilità: sì. Test: `npm test` sul mio PC, 79 passati, 0 falliti.
> Impatto: l'admin vede ancora tutto lo storico (test "con il ruolo giusto
> (admin_sicurezza): 200"). Approvo e unisco.

Si commenta il codice, non la persona.

## Gestione dei conflitti

Se un conflitto non si risolve in 10 minuti, si chiama un altro membro del
team prima di forzare una scelta da soli. Mai `git push --force` su `main`.

## Definition of Done

Una issue è fatta quando:

- il codice è mergiato su `main` tramite PR approvata
- tutti i criteri "Fatto quando" della voce di backlog sono soddisfatti
- esiste un modo di verificarla (test automatico o passi manuali descritti nella PR)
- la documentazione in `docs/` è aggiornata se la modifica la riguarda
- nessun secret, credenziale o file `.env` è presente nel codice (RNF4)
- la issue collegata è spostata in "fatto"

## Issue e board

Le issue vivono in GitHub Issues di questo repository, la board in GitHub
Projects. Stati:

```
da fare → in corso → in revisione → fatto
```
