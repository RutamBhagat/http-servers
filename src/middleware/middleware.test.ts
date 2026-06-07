import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";
import { bearerTokenSchema } from "./authMiddleware.js";
import { config } from "../config.js";
import { middlewareMetricsInc } from "./middlewareMetricsInc.js";

describe("Hono middleware", () => {
  beforeEach(() => {
    config.api.fileserverHits = 0;
  });

  it("increments file server metrics for mounted routes", async () => {
    const app = new Hono();
    app.use("/app/*", middlewareMetricsInc);
    app.get("/app/index.html", (c) => c.text("OK"));

    const res = await app.request("/app/index.html");

    expect(res.status).toBe(200);
    expect(config.api.fileserverHits).toBe(1);
  });
});

describe("bearer token parsing", () => {
  it("extracts a bearer token from the authorization header value", () => {
    expect(bearerTokenSchema.parse("Bearer token-123")).toBe("token-123");
  });

  it("rejects missing bearer tokens", () => {
    expect(() => bearerTokenSchema.parse(undefined)).toThrow();
  });
});
