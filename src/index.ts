import { serveStatic } from "hono/bun";
import { app } from "./app.js";
import { middlewareMetricsInc } from "./middleware/middlewareMetricsInc.js";

app.use("/app/*", middlewareMetricsInc);
app.use("/app/*", serveStatic({ root: "./src" }));

const server = Bun.serve({
  port: 8080,
  fetch: app.fetch,
});

console.log(`Server is running at http://localhost:${server.port}`);
