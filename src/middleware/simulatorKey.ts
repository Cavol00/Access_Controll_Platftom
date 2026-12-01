import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { config } from "../config.js";
import { UnauthorizedError } from "../errors.js";

/**
 * Confronta due chiavi in tempo costante (#93). Prima si calcola lo SHA-256 di
 * entrambe: gli hash hanno sempre 32 byte, quindi timingSafeEqual si può usare
 * sempre e il tempo non dipende né dal punto in cui le chiavi differiscono né
 * dalla loro lunghezza. Prima il confronto usciva subito se le lunghezze erano
 * diverse, e il tempo di risposta rivelava quanto era lunga la chiave.
 */
export function keyMatches(received: string, expected: string): boolean {
  const a = createHash("sha256").update(received).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b) && received.length > 0;
}

/**
 * Lascia passare solo le richieste che arrivano dal lettore badge (oggi il
 * simulatore): devono avere l'header `X-API-Key` uguale a SIMULATOR_API_KEY.
 */
export const requireSimulatorKey: RequestHandler = (req, _res, next) => {
  const valid = keyMatches(req.header("X-API-Key") ?? "", config.simulatorApiKey);
  next(valid ? undefined : new UnauthorizedError("chiave del lettore badge mancante o non valida"));
};
