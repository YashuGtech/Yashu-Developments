import initSqlJs from "sql.js";
import { downloadDbFromSupabase, uploadDbToSupabase, LOCAL_CACHE_PATH, isDbCachedLocally } from "./supabase-client";
import fs from "fs";

let SQL: any = null;

async function getSQL() {
  if (!SQL) SQL = await initSqlJs();
  return SQL;
}

// Open DB from Supabase (via local cache)
async function openDb(): Promise<any | null> {
  try {
    const buf = await downloadDbFromSupabase();
    if (!buf) return null;
    const sql = await getSQL();
    return new sql.Database(buf);
  } catch {
    return null;
  }
}

function saveDb(db: any) {
  const data = db.export();
  const buf = Buffer.from(data);
  fs.writeFileSync(LOCAL_CACHE_PATH, buf);
  // Re-upload to Supabase in background
  uploadDbToSupabase(buf).catch(() => {});
}

function queryAll(db: any, sql: string, params: any[] = []): any[] {
  try {
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);
    const rows: any[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  } catch {
    return [];
  }
}

function queryOne(db: any, sql: string, params: any[] = []): any {
  return queryAll(db, sql, params)[0] || null;
}

function unixToDate(ts: any): Date {
  if (!ts) return new Date();
  const n = typeof ts === "string" ? parseInt(ts) : ts;
  return new Date(n * 1000);
}

export function isDbUploaded(): boolean {
  return isDbCachedLocally();
}

// ── Stats ─────────────────────────────────────────────────────────────────

export async function dbGetStats() {
  const db = await openDb();
  if (!db) return null;
  const total = queryOne(db, "SELECT COUNT(*) as c FROM users")?.c || 0;
  const tday = Math.floor(Date.now() / 1000) - 86400;
  const active = queryOne(db, "SELECT COUNT(*) as c FROM users WHERE last_mine >= ?", [tday])?.c || 0;
  const referrals = queryOne(db, "SELECT COALESCE(SUM(referral_count),0) as s FROM users")?.s || 0;
  const paid = queryOne(db, "SELECT COALESCE(SUM(amount_usdt),0) as s FROM withdrawals WHERE status='approved'")?.s || 0;
  const totalBalance = queryOne(db, "SELECT COALESCE(SUM(balance),0) as s FROM users")?.s || 0;
  const pendingTge = queryOne(db, "SELECT COUNT(*) as c FROM tge_requests WHERE status='pending'")?.c || 0;
  const pendingPresale = queryOne(db, "SELECT COUNT(*) as c FROM presale_requests WHERE status='pending'")?.c || 0;
  const pendingWd = queryOne(db, "SELECT COUNT(*) as c FROM withdrawals WHERE status='pending'")?.c || 0;
  db.close();
  return {
    totalUsers: total, activeToday: active, totalReferrals: referrals,
    totalPaidOut: parseFloat(paid) || 0, totalBalance: parseFloat(totalBalance) || 0,
    pendingTge, pendingPresale, pendingWithdrawals: pendingWd,
  };
}

// ── Users ─────────────────────────────────────────────────────────────────

export async function dbGetUsers() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db, "SELECT * FROM users ORDER BY joined_at DESC");
  db.close();
  return rows.map(mapUser);
}

export async function dbGetLeaderboard(limit = 20) {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db, "SELECT * FROM users WHERE referral_count > 0 ORDER BY referral_count DESC LIMIT ?", [limit]);
  db.close();
  return rows.map((r, i) => ({ ...mapUser(r), rank: i + 1 }));
}

// ── TGE Requests ──────────────────────────────────────────────────────────

export async function dbGetTgeRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db,
    "SELECT t.*, u.username, u.full_name, u.balance FROM tge_requests t LEFT JOIN users u ON t.user_id=u.user_id ORDER BY t.created_at DESC"
  );
  db.close();
  return rows.map(mapTge);
}

export async function dbGetPendingTgeRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db,
    "SELECT t.*, u.username, u.full_name, u.balance FROM tge_requests t LEFT JOIN users u ON t.user_id=u.user_id WHERE t.status='pending' ORDER BY t.created_at"
  );
  db.close();
  return rows.map(mapTge);
}

export async function dbUpdateTgeStatus(id: number, status: string) {
  const db = await openDb();
  if (!db) return false;
  db.run("UPDATE tge_requests SET status=?, reviewed_at=? WHERE id=?", [status, Math.floor(Date.now() / 1000), id]);
  if (status === "approved") {
    const req = queryOne(db, "SELECT user_id FROM tge_requests WHERE id=?", [id]);
    if (req) db.run("UPDATE users SET tge_joined=1 WHERE user_id=?", [req.user_id]);
  }
  saveDb(db);
  db.close();
  return true;
}

// ── Presale Requests ──────────────────────────────────────────────────────

export async function dbGetPresaleRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db,
    "SELECT p.*, u.username, u.full_name FROM presale_requests p LEFT JOIN users u ON p.user_id=u.user_id ORDER BY p.created_at DESC"
  );
  db.close();
  return rows.map(mapPresale);
}

export async function dbGetPendingPresaleRequests() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db,
    "SELECT p.*, u.username, u.full_name FROM presale_requests p LEFT JOIN users u ON p.user_id=u.user_id WHERE p.status='pending' ORDER BY p.created_at"
  );
  db.close();
  return rows.map(mapPresale);
}

export async function dbUpdatePresaleStatus(id: number, status: string) {
  const db = await openDb();
  if (!db) return false;
  db.run("UPDATE presale_requests SET status=?, reviewed_at=? WHERE id=?", [status, Math.floor(Date.now() / 1000), id]);
  if (status === "approved") {
    const req = queryOne(db, "SELECT user_id FROM presale_requests WHERE id=?", [id]);
    if (req) {
      db.run("UPDATE users SET presale_joined=1 WHERE user_id=?", [req.user_id]);
      db.run("UPDATE users SET balance=balance+600 WHERE user_id=?", [req.user_id]); // 10000 GTC * 0.06
    }
  }
  saveDb(db);
  db.close();
  return true;
}

// ── Withdrawals ───────────────────────────────────────────────────────────

export async function dbGetWithdrawals() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db,
    "SELECT w.*, u.username, u.full_name FROM withdrawals w LEFT JOIN users u ON w.user_id=u.user_id ORDER BY w.created_at DESC"
  );
  db.close();
  return rows.map(mapWithdrawal);
}

export async function dbGetPendingWithdrawals() {
  const db = await openDb();
  if (!db) return [];
  const rows = queryAll(db,
    "SELECT w.*, u.username, u.full_name FROM withdrawals w LEFT JOIN users u ON w.user_id=u.user_id WHERE w.status='pending' ORDER BY w.created_at"
  );
  db.close();
  return rows.map(mapWithdrawal);
}

export async function dbUpdateWithdrawalStatus(id: number, status: string) {
  const db = await openDb();
  if (!db) return false;
  db.run("UPDATE withdrawals SET status=?, reviewed_at=? WHERE id=?", [status, Math.floor(Date.now() / 1000), id]);
  saveDb(db);
  db.close();
  return true;
}

// ── Mappers ───────────────────────────────────────────────────────────────

function mapUser(r: any) {
  const nameParts = (r.full_name || "").trim().split(" ");
  return {
    id: r.user_id,
    telegramId: String(r.user_id),
    username: r.username || null,
    firstName: nameParts[0] || null,
    lastName: nameParts.slice(1).join(" ") || null,
    balance: parseFloat(r.balance) || 0,
    referrals: r.referral_count || 0,
    referredBy: r.referred_by || null,
    wallet: null,
    isActive: r.verified === 1 || r.verified === "1",
    tgeJoined: r.tge_joined === 1 || r.tge_joined === "1",
    presaleJoined: r.presale_joined === 1 || r.presale_joined === "1",
    joinedAt: unixToDate(r.joined_at),
    lastActive: unixToDate(r.last_mine || r.joined_at),
    withdrawalPercent: r.withdrawal_percent || 0,
  };
}

function mapTge(r: any) {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username || null,
    fullName: r.full_name || null,
    userBalance: parseFloat(r.balance) || 0,
    oxapayTrack: r.oxapay_track || null,
    txHash: null,
    status: r.status || "pending",
    createdAt: unixToDate(r.created_at),
    reviewedAt: r.reviewed_at ? unixToDate(r.reviewed_at) : null,
    adminNotes: null,
  };
}

function mapPresale(r: any) {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username || null,
    fullName: r.full_name || null,
    oxapayTrack: r.oxapay_track || null,
    txHash: r.tx_hash || null,
    status: r.status || "pending",
    createdAt: unixToDate(r.created_at),
    reviewedAt: r.reviewed_at ? unixToDate(r.reviewed_at) : null,
    adminNotes: null,
  };
}

function mapWithdrawal(r: any) {
  return {
    id: r.id,
    userId: r.user_id,
    username: r.username || null,
    fullName: r.full_name || null,
    type: r.type || "usdt",
    amountGtc: parseFloat(r.amount_gtc) || 0,
    amount: parseFloat(r.amount_usdt) || 0,
    wallet: r.bnb_address || "",
    status: r.status || "pending",
    requestedAt: unixToDate(r.created_at),
    processedAt: r.reviewed_at ? unixToDate(r.reviewed_at) : null,
    adminNotes: null,
  };
}
