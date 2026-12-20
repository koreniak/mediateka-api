import path from "node:path";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";

const OPENAPI_FILE = path.join(import.meta.dirname, "../../docs/openapi.yaml");

export const docsRouter = Router();

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile(OPENAPI_FILE);
});

// The Swagger UI page loads its assets by relative paths, so it needs the
// trailing slash: `/docs` alone would load them from the site root.
docsRouter.get("/", (req, res, next) => {
  if (!req.originalUrl.split("?")[0]?.endsWith("/")) {
    res.redirect(301, `${req.baseUrl}/`);
    return;
  }
  next();
});

// `setup` answers every request it gets with the page, so it is mounted only
// on `GET /`. Other paths and methods fall through to `notFound`.
docsRouter.get(
  "/",
  swaggerUi.setup(undefined, {
    customSiteTitle: "mediateka-api",
    swaggerOptions: { url: "/docs/openapi.yaml" },
  }),
);

// The files the page links to (see the HTML in swagger-ui-express). `serve`
// would expose the whole swagger-ui-dist folder, including its own demo
// `index.html`, so it gets only these paths.
const PAGE_ASSETS = [
  "/swagger-ui.css",
  "/swagger-ui-bundle.js",
  "/swagger-ui-standalone-preset.js",
  "/swagger-ui-init.js",
  "/favicon-32x32.png",
  "/favicon-16x16.png",
];

docsRouter.get(PAGE_ASSETS, swaggerUi.serve);
