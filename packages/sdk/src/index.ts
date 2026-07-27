//* Libraries imports
import type { HealthResponse } from "@meawmail/shared";

//* Local imports
import { createApiClient } from "./client";

//* Types imports
import type { ApiClient } from "./client";

export type { App } from "@meawmail/api";
export type { ApiClient, CreateApiClientOptions } from "./client";
export { createApiClient } from "./client";

export type MeawmailClientOptions = {
  apiKey: string;
  baseUrl?: string;
};

export class Meawmail {
  private readonly client: ApiClient;

  constructor(options: MeawmailClientOptions) {
    this.client = createApiClient({
      baseUrl: options.baseUrl,
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
      },
    });
  }

  /** Low-level Eden Treaty client (typed routes). */
  get api(): ApiClient {
    return this.client;
  }

  async health(): Promise<HealthResponse> {
    const { data, error } = await this.client.health.get();

    if (error || !data) {
      throw new Error(
        `Health check failed with status ${error?.status ?? "unknown"}`,
      );
    }

    return data;
  }
}
