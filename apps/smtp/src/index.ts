//* Libraries imports
//* Local imports
import type { HealthResponse } from "@meawmail/shared";

const port = Number(process.env.SMTP_HEALTH_PORT ?? 3025);

/**
 * SMTP ingress skeleton.
 * Inbound SMTP (port 25) will be wired in a later step.
 * For now this process only exposes a health endpoint.
 */
const server = Bun.serve({
  port,
  fetch(request): Response {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      const body: HealthResponse = {
        status: "ok",
        service: "smtp",
      };

      return Response.json(body);
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`Meawmail SMTP health listening on http://localhost:${server.port}`);
console.log("SMTP listener (port 25) is not started yet — scaffold only.");
