import { app } from "./app.js";
import { config } from "./config.js";

const server = app.listen(config.port, () => console.log(`
Server avviato su http://localhost:${config.port}`
));

// Kubernetes ferma un Pod mandando SIGTERM. Dentro il container node è il
// processo 1, che non ha un comportamento predefinito per i segnali: senza
// questo gestore il Pod verrebbe ucciso solo dopo 30 secondi di attesa.
process.on("SIGTERM", () => {
  console.log("SIGTERM ricevuto: chiudo il server");
  server.close(() => process.exit(0));
});
