import { Hono } from "hono";
import { config } from "../config.js";
import { deleteUsers } from "../db/queries/users.js";
import { env } from "../env.js";

export const adminRouter = new Hono();

adminRouter.get("/metrics", (c) =>
  c.html(`
    <html>
    <body>
        <h1>Welcome, Chirpy Admin</h1>
        <p>Chirpy has been visited ${config.api.fileserverHits} times!</p>
    </body>
    </html>
  `),
);

adminRouter.post("/reset", async (c) => {
  if (env.PLATFORM !== "dev") {
    return c.text("Forbidden", 403);
  }

  await deleteUsers();
  return c.text("Users deleted");
});
