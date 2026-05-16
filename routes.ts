import type { Express, Request, Response, NextFunction } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAnnouncementSchema, insertBotSettingsSchema, insertRequiredChannelSchema } from "@shared/schema";
import { startTelegramBot, sendAnnouncementToUsers } from "./telegram-bot";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import {
  isDbUploaded, dbGetStats, dbGetUsers, dbGetLeaderboard,
  dbGetTgeRequests, dbGetPendingTgeRequests, dbUpdateTgeStatus,
  dbGetPresaleRequests, dbGetPendingPresaleRequests, dbUpdatePresaleStatus,
  dbGetWithdrawals, dbGetPendingWithdrawals, dbUpdateWithdrawalStatus,
} from "./db-manager";
import { uploadDbToSupabase, getDbMetaFromSupabase } from "./supabase-client";

// ── Upload directories ────────────────────────────────────────────────────────
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const mediaUpload = multer({
  dest: uploadDir,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /jpeg|jpg|png|gif|mp4|mov|avi|mp3|wav|ogg|pdf|doc|docx/.test(
      path.extname(file.originalname).toLowerCase()
    );
    cb(null, ok);
  },
});

const dbUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    // Accept .db extension OR any binary/octet file (some browsers send generic mime)
    const extOk = /\.db$/i.test(file.originalname);
    const mimeOk = [
      "application/octet-stream",
      "application/x-sqlite3",
      "application/vnd.sqlite3",
      "",
    ].includes(file.mimetype);
    if (extOk || mimeOk) cb(null, true);
    else cb(new Error("Only SQLite .db files are allowed"));
  },
});

// ── Stateless HMAC auth — survives server restarts ────────────────────────────
const TOKEN_SECRET = process.env.TOKEN_SECRET || "gtcbot_admin_secret_2025";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function makeToken(role: string, email: string): string {
  const payload = Buffer.from(JSON.stringify({ role, email, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifyToken(token: string, role: string): boolean {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return false;
    const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("hex");
    if (sig !== expected) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.role !== role) return false;
    if (Date.now() > data.exp) return false;
    return true;
  } catch {
    return false;
  }
}

function getTokenData(token: string): any {
  try {
    const [payload] = token.split(".");
    return JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch { return null; }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!verifyToken(token, "admin")) return res.status(401).json({ message: "Unauthorized" });
  next();
}

function requireManager(req: Request, res: Response, next: NextFunction) {
  const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!verifyToken(token, "manager")) return res.status(401).json({ message: "Unauthorized" });
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  startTelegramBot();

  // ── Admin Auth ──────────────────────────────────────────────────────────────
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      const storedEmail = (await storage.getBotSetting("admin_email"))?.value || "Gtech@panel";
      const storedPassword = (await storage.getBotSetting("admin_password"))?.value || "GtechProject";
      if (email !== storedEmail || password !== storedPassword)
        return res.status(401).json({ message: "Invalid email or password" });
      res.json({ token: makeToken("admin", storedEmail), email: storedEmail });
    } catch { res.status(500).json({ message: "Login failed" }); }
  });

  app.post("/api/auth/logout", (_req, res) => res.json({ message: "Logged out" }));

  app.get("/api/auth/me", requireAdmin, async (req, res) => {
    const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
    const data = getTokenData(token);
    res.json({ email: data?.email || "Gtech@panel" });
  });

  app.post("/api/auth/change-password", requireAdmin, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const stored = (await storage.getBotSetting("admin_password"))?.value || "GtechProject";
      if (currentPassword !== stored)
        return res.status(400).json({ message: "Current password is incorrect" });
      if (!newPassword || newPassword.length < 6)
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      await storage.setBotSetting({ key: "admin_password", value: newPassword });
      res.json({ message: "Password changed successfully" });
    } catch { res.status(500).json({ message: "Failed to change password" }); }
  });

  // ── Manager Auth ────────────────────────────────────────────────────────────
  app.post("/api/manager/login", (req, res) => {
    const { email, password } = req.body;
    const manEmail = process.env.MANAGER_EMAIL || "premlalh794@gmail.com";
    const manPass  = process.env.MANAGER_PASSWORD || "Yashu100";
    if (email !== manEmail || password !== manPass)
      return res.status(401).json({ message: "Invalid manager credentials" });
    res.json({ token: makeToken("manager", email), email });
  });

  app.post("/api/manager/logout", (_req, res) => res.json({ message: "Logged out" }));

  app.get("/api/manager/me", requireManager, (req, res) => {
    const token = (req.headers.authorization || "").replace("Bearer ", "").trim();
    const data = getTokenData(token);
    res.json({ email: data?.email });
  });

  // ── Manager: Upload DB ──────────────────────────────────────────────────────
  app.post("/api/manager/upload-db", requireManager, (req, res, next) => {
    dbUpload.single("database")(req, res, (err) => {
      if (err) {
        console.error("Multer error:", err.message);
        return res.status(400).json({ message: err.message || "File upload failed" });
      }
      next();
    });
  }, async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file received. Make sure you select a .db file." });
      }
      console.log("Uploading DB file:", req.file.originalname, req.file.size, "bytes");
      await uploadDbToSupabase(req.file.buffer);
      const stats = await dbGetStats();
      res.json({
        message: "Database uploaded and synced successfully",
        stats,
        uploadedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error("DB upload error:", error);
      res.status(500).json({ message: error.message || "Upload failed" });
    }
  });

  // ── Manager: Status & Data ──────────────────────────────────────────────────
  app.get("/api/manager/status", requireManager, async (_req, res) => {
    try {
      const hasDb = isDbUploaded();
      const meta = await getDbMetaFromSupabase().catch(() => null);
      const stats = hasDb ? await dbGetStats().catch(() => null) : null;
      res.json({ hasDatabase: hasDb, meta, stats });
    } catch { res.status(500).json({ message: "Failed to get status" }); }
  });

  app.get("/api/manager/users",        requireManager, async (_req, res) => { try { res.json(await dbGetUsers());          } catch { res.status(500).json({ message: "Failed" }); }});
  app.get("/api/manager/tge-requests", requireManager, async (_req, res) => { try { res.json(await dbGetTgeRequests());    } catch { res.status(500).json({ message: "Failed" }); }});
  app.get("/api/manager/presale-requests", requireManager, async (_req, res) => { try { res.json(await dbGetPresaleRequests()); } catch { res.status(500).json({ message: "Failed" }); }});
  app.get("/api/manager/withdrawals",  requireManager, async (_req, res) => { try { res.json(await dbGetWithdrawals());    } catch { res.status(500).json({ message: "Failed" }); }});

  // ── Manager: Download full project as ZIP (Vercel/Netlify/Railway-ready)
  app.get("/download/project", requireManager, async (_req, res) => {
    try {
      const { execSync } = await import("child_process");
      const JSZip = (await import("jszip")).default;
      const root = process.cwd();

      // ── Step 1: Build if dist is missing ──────────────────────────────────
      if (!fs.existsSync(path.join(root, "dist", "index.js"))) {
        try { execSync("npm run build", { cwd: root, stdio: "pipe", timeout: 120_000 }); }
        catch { /* non-fatal */ }
      }

      // ── Step 2: Collect all file paths ────────────────────────────────────
      const SRC_SKIP = new Set([
        "node_modules", ".git", "dist", ".cache",
        ".local", ".config", ".npm", ".upm",
        "uploads", "attached_assets",
      ]);

      // Returns array of { abs: string, rel: string } for all files under dir
      const collectFiles = (dir: string, relBase: string, skipSet: Set<string>, skipDot: boolean): Array<{abs:string,rel:string}> => {
        const out: Array<{abs:string,rel:string}> = [];
        let entries: fs.Dirent[];
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
        for (const e of entries) {
          if (skipSet.has(e.name)) continue;
          if (skipDot && e.name.startsWith(".")) continue;
          const abs = path.join(dir, e.name);
          const rel = relBase ? `${relBase}/${e.name}` : e.name;
          if (e.isDirectory()) {
            out.push(...collectFiles(abs, rel, skipSet, skipDot));
          } else {
            try { if (fs.statSync(abs).size < 10 * 1024 * 1024) out.push({ abs, rel }); } catch {}
          }
        }
        return out;
      };

      // ── Step 3: Build the ZIP ──────────────────────────────────────────────
      const zip = new JSZip();

      // Source files (no dot files, no heavy dirs)
      for (const { abs, rel } of collectFiles(root, "", SRC_SKIP, true)) {
        zip.file(rel, fs.readFileSync(abs));
      }

      // Pre-built dist/ (so Vercel can deploy without re-building)
      const distDir = path.join(root, "dist");
      if (fs.existsSync(distDir)) {
        for (const { abs, rel } of collectFiles(distDir, "dist", new Set(), false)) {
          zip.file(rel, fs.readFileSync(abs));
        }
      }

      // ── Step 4: Inject deployment config files ─────────────────────────────
      zip.file("vercel.json", JSON.stringify({
        version: 2,
        buildCommand: "npm run build",
        outputDirectory: "dist/public",
        rewrites: [
          { source: "/api/:path*",      destination: "/api/index" },
          { source: "/download/:path*", destination: "/api/index" },
          { source: "/:path*",          destination: "/index.html" },
        ],
      }, null, 2));

      zip.file("netlify.toml", [
        "[build]",
        '  command   = "npm run build"',
        '  publish   = "dist/public"',
        "",
        "[build.environment]",
        '  NODE_VERSION = "20"',
        '  NODE_ENV     = "production"',
        "",
        "[[redirects]]",
        '  from   = "/*"',
        '  to     = "/index.html"',
        '  status = 200',
      ].join("\n"));

      zip.file("env.example", [
        "# Rename this file to .env and fill in your values",
        "SUPABASE_URL=https://your-project.supabase.co",
        "SUPABASE_KEY=your-supabase-anon-key",
        "ADMIN_EMAIL=Gtech@panel",
        "ADMIN_PASS=GtechProject",
        "JWT_SECRET=change-me-to-a-random-secret",
        "BOT_TOKEN=your-telegram-bot-token",
        "NODE_ENV=production",
      ].join("\n"));

      // api/index.ts – Vercel serverless handler
      zip.file("api/index.ts", [
        'import express from "express";',
        'import { registerRoutes } from "../server/routes.js";',
        "",
        "const app = express();",
        'app.use(express.json({ limit: "50mb" }));',
        "app.use(express.urlencoded({ extended: false }));",
        "",
        "let initPromise: Promise<any> | null = null;",
        "const ensureInit = () => {",
        "  if (!initPromise) initPromise = registerRoutes(app).catch(() => {});",
        "  return initPromise;",
        "};",
        "ensureInit();",
        "",
        "export default async (req: any, res: any) => {",
        "  await ensureInit();",
        "  return app(req, res);",
        "};",
      ].join("\n"));

      // ── Step 5: Stream the ZIP ─────────────────────────────────────────────
      const buf = await zip.generateAsync({
        type: "nodebuffer",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });

      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", 'attachment; filename="gtc-bot-admin-panel.zip"');
      res.setHeader("Content-Length", buf.length);
      res.send(buf);
    } catch (err: any) {
      console.error("ZIP error:", err);
      res.status(500).json({ message: err?.message || "Failed to generate zip" });
    }
  });

  // ── Admin routes (all require admin token) ──────────────────────────────────
  app.use("/api", requireAdmin);

  // ── Users ───────────────────────────────────────────────────────────────────
  app.get("/api/users", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetUsers());
      res.json(await storage.getAllUsers());
    } catch { res.status(500).json({ message: "Failed to fetch users" }); }
  });

  app.get("/api/users/stats", async (_req, res) => {
    try {
      if (isDbUploaded()) {
        const s = await dbGetStats();
        return res.json(s || { totalUsers: 0, activeToday: 0, totalReferrals: 0, totalPaidOut: 0 });
      }
      res.json(await storage.getUserStats());
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.get("/api/users/leaderboard", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      if (isDbUploaded()) return res.json(await dbGetLeaderboard(limit));
      res.json(await storage.getReferralLeaderboard(limit));
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(parseInt(req.params.id));
      if (!user) return res.status(404).json({ message: "Not found" });
      res.json(user);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.updateUser(parseInt(req.params.id), req.body);
      if (!user) return res.status(404).json({ message: "Not found" });
      res.json(user);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  // ── Withdrawals ─────────────────────────────────────────────────────────────
  app.get("/api/withdrawals", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetWithdrawals());
      res.json(await storage.getAllWithdrawals());
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.get("/api/withdrawals/pending", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPendingWithdrawals());
      res.json(await storage.getPendingWithdrawals());
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.patch("/api/withdrawals/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;
      if (!["approved", "rejected"].includes(status))
        return res.status(400).json({ message: "Invalid status" });
      if (isDbUploaded()) {
        await dbUpdateWithdrawalStatus(id, status);
        return res.json({ id, status, message: "Updated" });
      }
      const w = await storage.updateWithdrawalStatus(id, status, adminNotes);
      if (!w) return res.status(404).json({ message: "Not found" });
      res.json(w);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  // ── TGE Requests ────────────────────────────────────────────────────────────
  app.get("/api/tge-requests", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetTgeRequests());
      const reqs = await storage.getAllTgeRequests();
      const enriched = await Promise.all(reqs.map(async r => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.get("/api/tge-requests/pending", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPendingTgeRequests());
      const reqs = await storage.getPendingTgeRequests();
      const enriched = await Promise.all(reqs.map(async r => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.patch("/api/tge-requests/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;
      if (!["approved", "rejected"].includes(status))
        return res.status(400).json({ message: "Invalid status" });
      if (isDbUploaded()) {
        await dbUpdateTgeStatus(id, status);
        return res.json({ id, status, message: "Updated" });
      }
      const r = await storage.updateTgeRequestStatus(id, status, adminNotes);
      if (!r) return res.status(404).json({ message: "Not found" });
      if (status === "approved") await storage.updateUser(r.userId, { tgeJoined: true });
      res.json(r);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  // ── Presale Requests ────────────────────────────────────────────────────────
  app.get("/api/presale-requests", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPresaleRequests());
      const reqs = await storage.getAllPresaleRequests();
      const enriched = await Promise.all(reqs.map(async r => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.get("/api/presale-requests/pending", async (_req, res) => {
    try {
      if (isDbUploaded()) return res.json(await dbGetPendingPresaleRequests());
      const reqs = await storage.getPendingPresaleRequests();
      const enriched = await Promise.all(reqs.map(async r => ({ ...r, user: await storage.getUser(r.userId) })));
      res.json(enriched);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.patch("/api/presale-requests/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;
      if (!["approved", "rejected"].includes(status))
        return res.status(400).json({ message: "Invalid status" });
      if (isDbUploaded()) {
        await dbUpdatePresaleStatus(id, status);
        return res.json({ id, status, message: "Updated" });
      }
      const r = await storage.updatePresaleRequestStatus(id, status, adminNotes);
      if (!r) return res.status(404).json({ message: "Not found" });
      if (status === "approved") {
        const user = await storage.getUser(r.userId);
        if (user) await storage.updateUser(r.userId, { presaleJoined: true, balance: user.balance + 10 });
      }
      res.json(r);
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  // ── Announcements ───────────────────────────────────────────────────────────
  app.get("/api/announcements", async (_req, res) => {
    try { res.json(await storage.getAllAnnouncements()); }
    catch { res.status(500).json({ message: "Failed" }); }
  });

  app.post("/api/announcements", mediaUpload.single("media"), async (req, res) => {
    try {
      const d = req.body;
      const validated = insertAnnouncementSchema.parse({
        content: d.content,
        messageType: d.messageType || "text",
        mediaUrl: req.file ? `/uploads/${req.file.filename}` : null,
        buttonText: d.buttonText || null,
        buttonUrl: d.buttonUrl || null,
        pinMessage: d.pinMessage === "true",
        disableNotification: d.disableNotification === "true",
      });
      const ann = await storage.createAnnouncement(validated);
      try {
        const count = await sendAnnouncementToUsers(ann);
        await storage.updateAnnouncementRecipientCount(ann.id, count);
      } catch {}
      res.json(ann);
    } catch { res.status(400).json({ message: "Failed to create announcement" }); }
  });

  // ── Settings ────────────────────────────────────────────────────────────────
  app.get("/api/settings", async (_req, res) => {
    try {
      const settings = await storage.getAllBotSettings();
      res.json(settings.filter(s => s.key !== "admin_password"));
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const results = [];
      for (const [key, value] of Object.entries(req.body)) {
        if (key === "admin_password") continue;
        const v = insertBotSettingsSchema.parse({ key, value: String(value) });
        results.push(await storage.setBotSetting(v));
      }
      res.json(results);
    } catch { res.status(400).json({ message: "Failed" }); }
  });

  // ── DB Status ───────────────────────────────────────────────────────────────
  app.get("/api/db-status", async (_req, res) => {
    try {
      const hasDb = isDbUploaded();
      const meta = await getDbMetaFromSupabase().catch(() => null);
      res.json({ hasDatabase: hasDb, meta });
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  // ── Channels ────────────────────────────────────────────────────────────────
  app.get("/api/channels", async (_req, res) => {
    try { res.json(await storage.getAllRequiredChannels()); }
    catch { res.status(500).json({ message: "Failed" }); }
  });

  app.post("/api/channels", async (req, res) => {
    try {
      const { channelUsername, channelTitle } = req.body;
      const v = insertRequiredChannelSchema.parse({ channelUsername, channelTitle: channelTitle || channelUsername, isActive: true });
      res.json(await storage.createRequiredChannel(v));
    } catch { res.status(400).json({ message: "Failed" }); }
  });

  app.delete("/api/channels/:id", async (req, res) => {
    try {
      await storage.deleteRequiredChannel(parseInt(req.params.id));
      res.json({ message: "Deleted" });
    } catch { res.status(500).json({ message: "Failed" }); }
  });

  app.use("/uploads", express.static(uploadDir));

  return createServer(app);
}
