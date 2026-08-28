import express from "express";
import path from "path";
import crypto from "crypto";
import cookieParser from "cookie-parser";
import { createServer as createViteServer } from "vite";
import { apiRouter } from "./server/routes/api";
import { sessionMiddleware } from "./server/middleware/session";

// Ephemeral per-boot random secret for signed cookies.
// Note: Set SESSION_SECRET environment variable if scaling past a single Cloud Run replica.
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Trust reverse proxy (Cloud Run / Nginx)
  app.set("trust proxy", 1);

  // Request body parsing
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Cookie parsing for secure session tokens
  app.use(cookieParser(SESSION_SECRET));

  // Issue & verify signed session cookies for rate-limiting and user memory isolation
  app.use(sessionMiddleware);

  // Mount Slothasf Backend API Router FIRST
  app.use("/api", apiRouter);

  // Vite middleware for development / Static file serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Slothasf AI Assistant Server running on http://localhost:${PORT}`);
  });
}

startServer();
