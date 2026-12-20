import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

describe("GET /docs", () => {
  it("redirects to the path with a trailing slash", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(301);
    expect(res.headers["location"]).toBe("/docs/");
  });

  it("serves the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs/");

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/html/);
    expect(res.text).toContain("swagger-ui");
  });
});

describe("assets of the Swagger UI page", () => {
  it.each([
    "/docs/swagger-ui.css",
    "/docs/swagger-ui-bundle.js",
    "/docs/swagger-ui-standalone-preset.js",
    "/docs/swagger-ui-init.js",
    "/docs/favicon-32x32.png",
    "/docs/favicon-16x16.png",
  ])("GET %s gives 200", async (path) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(200);
  });
});

describe("unknown routes under /docs", () => {
  it.each([
    ["GET", "/docs/typo"],
    ["POST", "/docs/"],
    ["DELETE", "/docs/openapi.yaml"],
    // Files of swagger-ui-dist that the page does not use.
    ["GET", "/docs/index.html"],
    ["GET", "/docs/README.md"],
    ["GET", "/docs/swagger-ui.js.map"],
  ] as const)("%s %s gives 404", async (method, path) => {
    const res =
      await request(app)[method.toLowerCase() as "get" | "post" | "delete"](
        path,
      );

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found" });
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("serves the OpenAPI description without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.text).toMatch(/^openapi: 3\.1\.0$/m);
  });
});
