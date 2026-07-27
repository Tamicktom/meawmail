//* Libraries imports
import { describe, expect, it } from "bun:test";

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
});
