import { verifyPassword } from "../auth/passwords.js";
import * as attempts from "../auth/loginAttempts.js";
import { createSession, deleteSession } from "../auth/sessions.js";
import { TooManyRequestsError, UnauthorizedError, ValidationError } from "../errors.js";
import * as operators from "../repositories/operators.repository.js";
import type { Role } from "../types.js";

export interface LoginResult {
  token: string;
  username: string;
  role: Role;
  expires_at: string;
}

export function login(body: unknown): LoginResult {
  const source = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const { username, password } = source;
  if (typeof username !== "string" || username === "" || typeof password !== "string" || password === "") {
    throw new ValidationError("username e password sono obbligatori");
  }

  // Il controllo viene prima della password: da bloccati non si prova nemmeno,
  // così anche la password giusta non conferma niente a chi sta indovinando.
  if (attempts.isBlocked(username)) {
    throw new TooManyRequestsError("troppi tentativi di login falliti: riprova più tardi");
  }

  const operator = operators.findByUsername(username);
  if (!operator || operator.active !== 1 || !verifyPassword(password, operator.password_hash)) {
    attempts.recordFailure(username);
    throw new UnauthorizedError("credenziali non valide");
  }

  attempts.reset(username);

  const { token, session } = createSession(operator.id, operator.username, operator.role);
  return { token, username: session.username, role: session.role, expires_at: session.expiresAt.toISOString() };
}

/** Logout (#93): cancella la sessione del token, che da subito riceve 401. */
export function logout(token: string): void {
  deleteSession(token);
}
