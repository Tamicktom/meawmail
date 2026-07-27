//* Libraries imports
import { describe, expect, it } from "bun:test";
import { treaty } from "@elysiajs/eden";

//* Local imports
import { healthResponseSchema } from "@meawmail/shared";
import { app } from "../src/index";

describe("GET /health", () => {
  it("returns 200 with a valid HealthResponse", async () => {
    const res = await app.handle(new Request("http://localhost/health"));

    expect(res.status).toBe(200);

    const body = healthResponseSchema.parse(await res.json());
    expect(body).toEqual({
      status: "ok",
      service: "api",
    });
  });

  it("is reachable via Eden Treaty with end-to-end types", async () => {
    const api = treaty(app);
    const { data, error } = await api.health.get();

    expect(error).toBeNull();
    expect(data).toEqual({
      status: "ok",
      service: "api",
    });
  });
});
