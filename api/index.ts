/**
 * Ingresso per Vercel (demo pubblica).
 *
 * Su Vercel il backend gira come funzione serverless: niente app.listen(),
 * Vercel passa ogni richiesta all'app Express esportata qui.
 *
 * - Il disco è in sola lettura tranne /tmp: il database di demo sta in
 *   /tmp/demo.sqlite e viene ricreato a ogni avvio a freddo della funzione.
 * - Al primo avvio si caricano i dati di test (seed) e si fanno passare gli
 *   scenari del simulatore, così lo storico non è vuoto.
 * - Solo dati e password DI PROVA: non è un ambiente di produzione.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { readFileSync } from "node:fs";

process.env.DB_PATH ??= "/tmp/demo.sqlite";
process.env.SIMULATOR_API_KEY ??= "chiave-demo-vercel-non-segreta";

type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let ready: Promise<Handler> | undefined;

async function init(): Promise<Handler> {
  // Import dinamici: config.ts legge le variabili d'ambiente quando viene caricato.
  const { app } = await import("../src/app.js");
  const { db } = await import("../src/db.js");
  const { seedTestData } = await import("../src/seed/testData.js");
  const { requestAccess } = await import("../src/services/accessEvents.service.js");

  const { n } = db.prepare("SELECT COUNT(*) AS n FROM buildings").get() as { n: number };
  if (n === 0) {
    seedTestData("dati_db_test.sql");
    const scenari = JSON.parse(readFileSync("simulator/scenari.json", "utf8")) as Record<string, unknown>[];
    for (const s of scenari) requestAccess(s);
  }
  return app as unknown as Handler;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  ready ??= init();
  const app = await ready;
  app(req, res);
}
