//* Libraries imports
import { treaty } from "@elysiajs/eden";

//* Types imports
import type { App } from "@meawmail/api";
import type { Treaty } from "@elysiajs/eden";

export type CreateApiClientOptions = {
  baseUrl?: string;
  headers?: Treaty.Config["headers"];
  fetch?: Treaty.Config["fetch"];
};

/**
 * Eden Treaty client typed against the Meawmail API.
 * Use from SDK, CLI, and web for end-to-end type safety.
 */
export function createApiClient(options: CreateApiClientOptions = {}) {
  const baseUrl = options.baseUrl ?? "http://localhost:3000";

  return treaty<App>(baseUrl, {
    headers: options.headers,
    fetch: options.fetch,
  });
}

export type ApiClient = ReturnType<typeof createApiClient>;
