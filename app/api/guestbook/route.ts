import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  hashClientIp,
  validateAndModerateInput,
} from "@/lib/guestbook-moderation";

export interface PublicGuestbookEntry {
  id: string;
  name: string;
  message: string;
  created_at: string;
}

interface StoredLocalEntry extends PublicGuestbookEntry {
  ip_hash: string;
  approved: boolean;
}

const MAX_BODY_BYTES = 4096;
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_POSTS_PER_WINDOW = 2;
const MIN_HUMAN_SUBMIT_MS = 1200;
const FEED_LIMIT = 50;

// In-memory rate-limit fast layer (augmented by persistent Supabase query in prod)
const memoryRateMap = new Map<string, { timestamps: number[]; lastMsg: string }>();

const SECURITY_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();

  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

function buildSupabaseHeaders(
  serviceKey: string,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceKey,
    Accept: "application/json",
    ...extra,
  };
  // Legacy service_role JWTs require Authorization: Bearer, while new sb_secret_ keys use apikey only
  const isJwt = serviceKey.startsWith("eyJ") && serviceKey.split(".").length === 3;
  if (isJwt) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  return headers;
}

function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "127.0.0.1";
}

function isAllowedOrigin(request: NextRequest): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "same-site" &&
    secFetchSite !== "none"
  ) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true;

  const allowedHosts = new Set<string>();
  const rawForwarded = request.headers.get("x-forwarded-host");
  if (rawForwarded) {
    rawForwarded.split(",").forEach((h) => {
      const clean = h.trim().toLowerCase();
      if (clean) allowedHosts.add(clean);
    });
  }
  const rawHost = request.headers.get("host");
  if (rawHost) allowedHosts.add(rawHost.trim().toLowerCase());
  if (process.env.VERCEL_URL) {
    allowedHosts.add(process.env.VERCEL_URL.trim().toLowerCase());
  }

  if (allowedHosts.size === 0) return true;

  try {
    const parsedOrigin = new URL(origin);
    return allowedHosts.has(parsedOrigin.host.toLowerCase());
  } catch {
    return false;
  }
}

async function verifyTurnstile(
  token: string,
  clientIp: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true; // Turnstile optional until configured
  if (!token) return false;

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    form.set("remoteip", clientIp);

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: form,
        cache: "no-store",
      }
    );

    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

/* ---------------- Local Fallback Storage (Dev Testing) ---------------- */

const LOCAL_FILE_PATH = path.join(
  process.cwd(),
  "data",
  "guestbook.local.json"
);

async function readLocalEntries(): Promise<StoredLocalEntry[]> {
  try {
    const raw = await fs.readFile(LOCAL_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as StoredLocalEntry[];
  } catch {
    // Seed a subtle welcome note on first local run
  }
  return [
    {
      id: "welcome-seed-01",
      name: "Adlianto",
      message:
        "Welcome to the guestbook. Leave a note, feedback, or say hello.",
      ip_hash: "seed",
      approved: true,
      created_at: new Date().toISOString(),
    },
  ];
}

async function writeLocalEntries(entries: StoredLocalEntry[]): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_FILE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_FILE_PATH,
    JSON.stringify(entries.slice(0, 200), null, 2),
    "utf8"
  );
}

/* ---------------- Supabase Server REST Helpers ---------------- */

async function fetchSupabaseEntries(
  url: string,
  serviceKey: string
): Promise<PublicGuestbookEntry[]> {
  const endpoint = `${url}/rest/v1/guestbook_entries?select=id,name,message,created_at&approved=eq.true&order=created_at.desc&limit=${FEED_LIMIT}`;
  const res = await fetch(endpoint, {
    method: "GET",
    headers: buildSupabaseHeaders(serviceKey),
    cache: "no-store",
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Supabase GET failed (${res.status}): ${errBody}`);
  }

  return (await res.json()) as PublicGuestbookEntry[];
}

async function checkSupabaseRateLimit(
  url: string,
  serviceKey: string,
  ipHash: string,
  message: string
): Promise<{ allowed: boolean; reason?: string }> {
  const sinceIso = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
  const params = new URLSearchParams({
    select: "id,message,created_at",
    ip_hash: `eq.${ipHash}`,
    created_at: `gte.${sinceIso}`,
    order: "created_at.desc",
    limit: String(MAX_POSTS_PER_WINDOW + 2),
  });

  const res = await fetch(
    `${url}/rest/v1/guestbook_entries?${params.toString()}`,
    {
      method: "GET",
      headers: buildSupabaseHeaders(serviceKey),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    return { allowed: true };
  }

  const recent = (await res.json()) as Array<{ message?: string }>;
  if (recent.length >= MAX_POSTS_PER_WINDOW) {
    return {
      allowed: false,
      reason: "Terlalu banyak pesan dalam waktu singkat. Coba lagi nanti.",
    };
  }

  const normalizedMsg = message.toLowerCase();
  if (recent.some((r) => (r.message || "").toLowerCase() === normalizedMsg)) {
    return {
      allowed: false,
      reason: "Pesan yang sama baru saja dikirim.",
    };
  }

  return { allowed: true };
}

async function insertSupabaseEntry(
  url: string,
  serviceKey: string,
  payload: { name: string; message: string; ip_hash: string }
): Promise<PublicGuestbookEntry> {
  const endpoint = `${url}/rest/v1/guestbook_entries?select=id,name,message,created_at`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: buildSupabaseHeaders(serviceKey, {
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify({
      name: payload.name,
      message: payload.message,
      ip_hash: payload.ip_hash,
      approved: true,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Supabase POST failed (${res.status}): ${errBody}`);
  }

  const rows = (await res.json()) as PublicGuestbookEntry[];
  if (!rows[0]) {
    throw new Error("Supabase returned empty insert result");
  }
  return rows[0];
}

/* ---------------- Route Handlers ---------------- */

export async function GET() {
  const supabase = getSupabaseConfig();

  try {
    if (supabase) {
      const entries = await fetchSupabaseEntries(
        supabase.url,
        supabase.serviceKey
      );
      return NextResponse.json(
        { entries, storage: "supabase" },
        { status: 200, headers: SECURITY_HEADERS }
      );
    }

    const localEntries = await readLocalEntries();
    const publicEntries: PublicGuestbookEntry[] = localEntries
      .filter((e) => e.approved)
      .slice(0, FEED_LIMIT)
      .map(({ id, name, message, created_at }) => ({
        id,
        name,
        message,
        created_at,
      }));

    return NextResponse.json(
      { entries: publicEntries, storage: "local" },
      { status: 200, headers: SECURITY_HEADERS }
    );
  } catch (err) {
    console.error("[guestbook] GET error:", err);
    return NextResponse.json(
      { error: "Gagal memuat pesan guestbook.", entries: [] },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}

export async function POST(request: NextRequest) {
  // 1. Strict Same-Origin / CSRF check
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: "Permintaan lintas domain tidak diizinkan." },
      { status: 403, headers: SECURITY_HEADERS }
    );
  }

  // 2. Content-Type check
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type harus application/json." },
      { status: 415, headers: SECURITY_HEADERS }
    );
  }

  // 3. Body size limit (prevent memory DoS)
  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca payload." },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Ukuran pesan melebihi batas." },
      { status: 413, headers: SECURITY_HEADERS }
    );
  }

  let body: {
    name?: unknown;
    message?: unknown;
    website?: unknown;
    elapsedMs?: unknown;
    openedAt?: unknown;
    turnstileToken?: unknown;
  };
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Format JSON tidak valid." },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  // 4. Honeypot trap — bots fill hidden `website` field; return fake 201 without storing
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json(
      {
        entry: {
          id: crypto.randomUUID(),
          name: "Visitor",
          message: "Received.",
          created_at: new Date().toISOString(),
        },
      },
      { status: 201, headers: SECURITY_HEADERS }
    );
  }

  // 5. Minimum human interaction time check (clock-skew safe via client elapsedMs)
  const now = Date.now();
  const elapsedMs =
    typeof body.elapsedMs === "number" && Number.isFinite(body.elapsedMs)
      ? body.elapsedMs
      : typeof body.openedAt === "number" && Number.isFinite(body.openedAt)
      ? Math.max(0, now - body.openedAt)
      : 0;

  if (elapsedMs < MIN_HUMAN_SUBMIT_MS) {
    return NextResponse.json(
      { error: "Tunggu sebentar sebelum mengirim pesan." },
      { status: 429, headers: SECURITY_HEADERS }
    );
  }

  // 6. Optional Cloudflare Turnstile verification (active automatically when TURNSTILE_SECRET_KEY is set)
  const clientIp = getClientIp(request);
  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken.trim() : "";
  const turnstileOk = await verifyTurnstile(turnstileToken, clientIp);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: "Verifikasi anti-bot gagal. Silakan coba lagi." },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  // 7. Sanitization + Profanity / Vulgarity / Spam URL Moderation
  const moderated = validateAndModerateInput(body.name, body.message);
  if (!moderated.ok) {
    return NextResponse.json(
      { error: moderated.error },
      { status: 400, headers: SECURITY_HEADERS }
    );
  }

  const { name, message } = moderated.data;
  const ipHash = hashClientIp(clientIp);

  // 8. In-Memory Rate Limit + Duplicate Message Check
  const existingMem = memoryRateMap.get(ipHash);
  const activeTimestamps = (existingMem?.timestamps || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );

  if (activeTimestamps.length >= MAX_POSTS_PER_WINDOW) {
    return NextResponse.json(
      {
        error:
          "Kamu sudah mengirim beberapa pesan barusan. Coba lagi dalam beberapa menit.",
      },
      { status: 429, headers: SECURITY_HEADERS }
    );
  }

  if (
    existingMem?.lastMsg &&
    existingMem.lastMsg === message.toLowerCase() &&
    activeTimestamps.length > 0
  ) {
    return NextResponse.json(
      { error: "Pesan yang sama baru saja dikirim." },
      { status: 429, headers: SECURITY_HEADERS }
    );
  }

  // 9. Persist to Supabase (with persistent DB rate limit) or Local Dev Fallback
  const supabase = getSupabaseConfig();

  try {
    if (supabase) {
      const dbRate = await checkSupabaseRateLimit(
        supabase.url,
        supabase.serviceKey,
        ipHash,
        message
      );
      if (!dbRate.allowed) {
        return NextResponse.json(
          { error: dbRate.reason || "Terlalu banyak permintaan." },
          { status: 429, headers: SECURITY_HEADERS }
        );
      }

      const created = await insertSupabaseEntry(
        supabase.url,
        supabase.serviceKey,
        { name, message, ip_hash: ipHash }
      );

      memoryRateMap.set(ipHash, {
        timestamps: [...activeTimestamps, now],
        lastMsg: message.toLowerCase(),
      });

      return NextResponse.json(
        { entry: created, storage: "supabase" },
        { status: 201, headers: SECURITY_HEADERS }
      );
    }

    // Prevent EROFS crash on Vercel serverless read-only filesystem when Supabase env is not set
    if (process.env.VERCEL === "1") {
      return NextResponse.json(
        {
          error:
            "Konfigurasi Supabase belum terpasang di Vercel Environment Variables (SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY).",
        },
        { status: 503, headers: SECURITY_HEADERS }
      );
    }

    // Local development fallback storage (until SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY are set)
    const entries = await readLocalEntries();
    const newEntry: StoredLocalEntry = {
      id: crypto.randomUUID(),
      name,
      message,
      ip_hash: ipHash,
      approved: true,
      created_at: new Date().toISOString(),
    };
    await writeLocalEntries([newEntry, ...entries]);

    memoryRateMap.set(ipHash, {
      timestamps: [...activeTimestamps, now],
      lastMsg: message.toLowerCase(),
    });

    return NextResponse.json(
      {
        entry: {
          id: newEntry.id,
          name: newEntry.name,
          message: newEntry.message,
          created_at: newEntry.created_at,
        },
        storage: "local",
      },
      { status: 201, headers: SECURITY_HEADERS }
    );
  } catch (err) {
    console.error("[guestbook] POST error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pesan. Coba lagi nanti." },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
