import { config } from "../config.js";

/**
 * Limite ai tentativi di login (#93). Per ogni username tiene, in memoria, gli
 * istanti dei tentativi falliti nella finestra. Oltre LOGIN_MAX_ATTEMPTS il
 * login viene rifiutato con 429 finché il tentativo più vecchio non esce dalla
 * finestra. Un login riuscito azzera il contatore. Come le sessioni, i dati si
 * perdono al riavvio: per una sola istanza (1 replica, #66) è sufficiente.
 */
const failures = new Map<string, number[]>();

function windowMs(): number {
  return config.loginWindowMinutes * 60 * 1000;
}

function recent(username: string, now: number): number[] {
  const list = (failures.get(username) ?? []).filter((t) => now - t < windowMs());
  if (list.length === 0) failures.delete(username);
  else failures.set(username, list);
  return list;
}

export function isBlocked(username: string, now = Date.now()): boolean {
  return recent(username, now).length >= config.loginMaxAttempts;
}

export function recordFailure(username: string, now = Date.now()): void {
  failures.set(username, [...recent(username, now), now]);
}

export function reset(username: string): void {
  failures.delete(username);
}
