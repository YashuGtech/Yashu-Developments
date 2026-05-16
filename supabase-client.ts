import { createClient } from "@supabase/supabase-js";
import ws from "ws";
import fs from "fs";
import path from "path";

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseKey, {
  realtime: { transport: ws as any },
});

export const BUCKET_NAME = "bot-databases";
export const DB_FILE_NAME = "bot_data.db";
export const LOCAL_CACHE_PATH = path.join(process.cwd(), "uploads", "bot_data.db");

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

export async function ensureBucketExists() {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some((b: any) => b.name === BUCKET_NAME);
    if (!exists) {
      await supabase.storage.createBucket(BUCKET_NAME, {
        public: false,
        fileSizeLimit: 100 * 1024 * 1024,
      });
    }
  } catch {
    // bucket may already exist
  }
}

export async function uploadDbToSupabase(fileBuffer: Buffer): Promise<void> {
  await ensureBucketExists();
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(DB_FILE_NAME, fileBuffer, {
      upsert: true,
      contentType: "application/octet-stream",
    });
  if (error) throw new Error(`Supabase upload failed: ${error.message}`);
  fs.writeFileSync(LOCAL_CACHE_PATH, fileBuffer);
}

export async function downloadDbFromSupabase(): Promise<Buffer | null> {
  if (fs.existsSync(LOCAL_CACHE_PATH)) {
    return fs.readFileSync(LOCAL_CACHE_PATH);
  }
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .download(DB_FILE_NAME);
    if (error || !data) return null;
    const arrayBuf = await data.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    fs.writeFileSync(LOCAL_CACHE_PATH, buf);
    return buf;
  } catch {
    return null;
  }
}

export async function getDbMetaFromSupabase(): Promise<{
  uploadedAt: string;
  sizeBytes: number;
} | null> {
  try {
    const { data } = await supabase.storage.from(BUCKET_NAME).list("", {
      search: DB_FILE_NAME,
    });
    if (!data || data.length === 0) return null;
    const file = data.find((f: any) => f.name === DB_FILE_NAME);
    if (!file) return null;
    return {
      uploadedAt: file.updated_at || file.created_at || new Date().toISOString(),
      sizeBytes: file.metadata?.size || 0,
    };
  } catch {
    return null;
  }
}

export function isDbCachedLocally(): boolean {
  return fs.existsSync(LOCAL_CACHE_PATH);
}
