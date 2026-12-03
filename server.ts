import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import path from "path";
import { openDb } from "./server/db";
import { createApp } from "./server/app";
import type { Ais } from "./server/ais";
import { runReminders } from "./server/reminders";
import { sweepExpiredSessions } from "./server/auth";
import { sweepExpiredTokens } from "./server/emailTokens";
import { sweepOrphanUploads } from "./server/uploads";
import { CONTENT_SECURITY_POLICY, renderIndexHtml, siteBase } from "./server/seo";
import { operatorFromEnv } from "./server/site";

async function startServer() {
  // `npm start` passes --prod; NODE_ENV=production works too (e.g. on a host that sets it).
  const isProduction = process.env.NODE_ENV === "production" || process.argv.includes("--prod");
  if (isProduction) process.env.NODE_ENV = "production";

  const distPath = path.join(process.cwd(), "dist");
  if (isProduction && !fs.existsSync(path.join(distPath, "index.html"))) {
    console.error("No build found in dist/. Run `npm run build` before `npm start`.");
    process.exit(1);
  }

  // Everything the app stores lives in one folder: the SQLite database and uploaded files.
  // Back it up (see `npm run backup`) and you have backed up the whole app.
  const dataDir = path.resolve(process.env.DATA_DIR || "data");
  const db = openDb(path.join(dataDir, "dockline.db"));
  console.log(`[data] ${dataDir}`);

  const app = createApp({ db, dataDir, isProduction });
  const ais = app.get("ais") as Ais;
  ais.start();
  console.log(ais.enabled ? "[ais] AISStream feed starting" : "[ais] off (no AISSTREAM_API_KEY)");
  if (!operatorFromEnv()) console.warn("[site] OPERATOR_NAME and OPERATOR_EMAIL are not set: the Terms and Privacy pages say nobody has named themselves as running this site.");

  // Housekeeping: expired sessions hourly, abandoned uploads daily.
  const housekeeping = () => {
    sweepExpiredSessions(db);
    sweepExpiredTokens(db);
  };
  housekeeping();
  setInterval(housekeeping, 3600_000).unref();
  // Licence-expiry and season reminders: checked at start and every six hours, each one emailed once.
  const remind = () => { try { const n = runReminders(app, db); if (n) console.log(`[reminders] ${n} sent`); } catch (e) { console.error("[reminders] failed:", e); } };
  remind();
  setInterval(remind, 6 * 3600_000).unref();
  sweepOrphanUploads(db, dataDir);
  setInterval(() => sweepOrphanUploads(db, dataDir), 86400_000).unref();

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // The page is rendered per request (share-image address) and carries the Content-Security-Policy; the files around it are static.
    const template = fs.readFileSync(path.join(distPath, "index.html"), "utf8");
    app.use(express.static(distPath, { index: false }));
    app.get("*", (req, res) => {
      // A missing file is a 404, not the app: a browser holding an old page asks for chunks that no longer exist.
      if (path.extname(req.path)) { res.status(404).type("text/plain").send("Not found"); return; }
      res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
      res.setHeader("Cache-Control", "no-cache");
      res.type("html").send(renderIndexHtml(template, siteBase(req)));
    });
  }

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    ais.stop();
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer();
