//* Libraries imports
import { createApiClient } from "@meawmail/sdk";

/**
 * Browser / dashboard Eden Treaty client.
 * Cookie/session headers can be layered here when auth lands.
 */
export const api = createApiClient({
  baseUrl: process.env.MEAWMAIL_API_URL ?? "http://localhost:3000",
  fetch: {
    credentials: "include",
  },
});
