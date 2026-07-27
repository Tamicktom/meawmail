//* Libraries imports
//* Local imports
import type { HealthResponse } from "@meawmail/shared";

export type MeawmailClientOptions = {
  apiKey: string;
  baseUrl?: string;
};

export class Meawmail {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: MeawmailClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl ?? "http://localhost:3000";
  }

  async health(): Promise<HealthResponse> {
    const response = await fetch(`${this.baseUrl}/health`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Health check failed with status ${response.status}`);
    }

    return (await response.json()) as HealthResponse;
  }
}
