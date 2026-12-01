import { config } from "../src/config.js";
import { OPERATORI_DI_PROVA, seedTestData } from "../src/seed/testData.js";

// Carica i dati di test (T21) nel database di DB_PATH.
// Uso: npm run seed (config/dev.env) oppure npm run seed:test (config/test.env).
try {
  seedTestData();
  console.log(`Dati di test caricati in ${config.dbPath}. Operatori di prova (password SOLO di prova):`);
  for (const op of OPERATORI_DI_PROVA) console.log(`  ${op.username.padEnd(16)} ${op.role.padEnd(18)} ${op.password}`);
} catch (errore) {
  console.error(`Dati di test non caricati: ${(errore as Error).message}`);
  process.exitCode = 1;
}
