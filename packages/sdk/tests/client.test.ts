//* Libraries imports
import { describe, expect, it } from "bun:test";
import { treaty } from "@elysiajs/eden";

//* Local imports
import { app } from "@meawmail/api";
import { createApiClient, Meawmail } from "../src/index";

describe("createApiClient", () => {
  it("exposes typed health route against the API instance", async () => {
    const client = treaty(app);
    const { data, error } = await client.health.get();

    expect(error).toBeNull();
    expect(data).toEqual({
      status: "ok",
      service: "api",
    });
  });

  it("builds a treaty client with the given base URL", () => {
    const client = createApiClient({ baseUrl: "http://localhost:3000" });

    expect(typeof client.health.get).toBe("function");
  });
});

describe("Meawmail", () => {
  it("exposes the Eden Treaty client via api", () => {
    const meaw = new Meawmail({ apiKey: "meaw_live_test" });

    expect(typeof meaw.api.health.get).toBe("function");
  });
});
