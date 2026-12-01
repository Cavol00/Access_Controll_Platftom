/**
 * Configurazione letta dalle variabili d'ambiente, una volta sola all'avvio.
 * I valori arrivano da fuori (config/dev.env, config/test.env, docker --env-file
 * o un Secret Kubernetes): il codice è lo stesso in ogni ambiente.
 *
 * Se manca una variabile obbligatoria, o un valore non è valido, il processo
 * scrive tutti i problemi su stderr e si ferma con codice 1: meglio non partire
 * che partire e rispondere male alla prima richiesta.
 */
const problemi: string[] = [];

function obbligatoria(nome: string): string {
  const valore = process.env[nome];
  if (!valore) {
    problemi.push(`manca ${nome}`);
    return "";
  }
  return valore;
}

/** PORT è facoltativa: se manca o è vuota vale 3000, altrimenti deve essere una porta valida. */
function porta(): number {
  const valore = process.env.PORT;
  if (valore === undefined || valore === "") return 3000;
  const numero = Number(valore);
  if (!Number.isInteger(numero) || numero < 1 || numero > 65535) {
    problemi.push(`PORT vale "${valore}": serve un numero intero tra 1 e 65535`);
  }
  return numero;
}

/** Intero positivo facoltativo: se manca o è vuoto vale il default. */
function interoPositivo(nome: string, predefinito: number): number {
  const valore = process.env[nome];
  if (valore === undefined || valore === "") return predefinito;
  const numero = Number(valore);
  if (!Number.isInteger(numero) || numero < 1) {
    problemi.push(`${nome} vale "${valore}": serve un numero intero maggiore di 0`);
  }
  return numero;
}

export const config = {
  port: porta(),
  dbPath: obbligatoria("DB_PATH"),
  simulatorApiKey: obbligatoria("SIMULATOR_API_KEY"),
  /** Tentativi di login sbagliati ammessi per username nella finestra (#93). */
  loginMaxAttempts: interoPositivo("LOGIN_MAX_ATTEMPTS", 5),
  /** Durata della finestra dei tentativi, in minuti (#93). */
  loginWindowMinutes: interoPositivo("LOGIN_WINDOW_MINUTES", 15),
};

if (problemi.length > 0) {
  console.error("Configurazione non valida:");
  for (const problema of problemi) console.error(`  - ${problema}`);
  console.error("Partite da .env.example: in locale copiatelo in config/dev.env e valorizzatelo.");
  process.exit(1);
}
