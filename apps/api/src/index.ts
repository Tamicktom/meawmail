//* Libraries imports
import { Elysia } from "elysia";

//* Local imports
import type { HealthResponse } from "@meawmail/shared";

const port = Number(process.env.PORT ?? 3000);

const app = new Elysia()
  .get("/health", (): HealthResponse => ({
    status: "ok",
    service: "api",
  }))
  .listen(port);

console.log(`Meawmail API listening on http://localhost:${app.server?.port}`);

export type App = typeof app;
