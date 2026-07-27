//* Libraries imports
import { renderToString } from "react-dom/server";

//* Components imports
import { App } from "./app";

const port = Number(process.env.PORT ?? 3001);

/**
 * Web dashboard skeleton.
 * TanStack Start will replace this placeholder server in a later step.
 * MVP scope: signup, login, and API key management only.
 */
const server = Bun.serve({
  port,
  fetch(): Response {
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Meawmail</title>
  </head>
  <body>
    <div id="root">${renderToString(<App />)}</div>
  </body>
</html>`;

    return new Response(html, {
      headers: {
        "content-type": "text/html; charset=utf-8",
      },
    });
  },
});

console.log(`Meawmail web listening on http://localhost:${server.port}`);
