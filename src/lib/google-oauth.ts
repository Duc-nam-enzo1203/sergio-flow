import crypto from "crypto";
import { cookies } from "next/headers";
import { getServerEnv } from "@/lib/env-store";

export const GOOGLE_ACCOUNTS_COOKIE = "sf_google_accounts";
export const GOOGLE_STATE_COOKIE = "sf_google_oauth_state";

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
].join(" ");

export interface StoredGoogleAccount {
  email: string;
  name: string;
  picture?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // epoch ms
  scopes?: string;
}

export function getGoogleOAuthConfig(origin?: string) {
  const clientId = getServerEnv("GOOGLE_CLIENT_ID");
  const clientSecret = getServerEnv("GOOGLE_CLIENT_SECRET");
  const redirectUri = (
    getServerEnv("GOOGLE_REDIRECT_URI") ||
    (origin ? `${origin}/api/google/callback` : "http://localhost:3000/api/google/callback")
  ).trim();

  return {
    clientId,
    clientSecret,
    redirectUri,
    configured: Boolean(clientId && clientSecret),
  };
}

function getEncryptionKey(): Buffer {
  const secret =
    getServerEnv("GOOGLE_TOKEN_SECRET") ||
    getServerEnv("GOOGLE_CLIENT_SECRET") ||
    "sergio-flow-local-google-oauth-secret-v1";
  return crypto.createHash("sha256").update(secret).digest();
}

function encryptJson(data: unknown): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decryptJson<T>(token: string): T | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export async function readStoredGoogleAccounts(): Promise<StoredGoogleAccount[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GOOGLE_ACCOUNTS_COOKIE)?.value;
  if (!raw) return [];
  const parsed = decryptJson<StoredGoogleAccount[]>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function writeStoredGoogleAccounts(accounts: StoredGoogleAccount[]) {
  const cookieStore = await cookies();
  if (accounts.length === 0) {
    cookieStore.delete(GOOGLE_ACCOUNTS_COOKIE);
    return;
  }
  const encoded = encryptJson(accounts);
  cookieStore.set(GOOGLE_ACCOUNTS_COOKIE, encoded, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function upsertStoredGoogleAccount(account: StoredGoogleAccount) {
  const existing = await readStoredGoogleAccounts();
  const normalized = account.email.toLowerCase();
  const prev = existing.find((a) => a.email.toLowerCase() === normalized);
  const merged: StoredGoogleAccount = {
    ...account,
    email: normalized,
    refreshToken: account.refreshToken || prev?.refreshToken,
  };
  const next = [
    merged,
    ...existing.filter((a) => a.email.toLowerCase() !== normalized),
  ];
  await writeStoredGoogleAccounts(next);
  return next;
}

export async function removeStoredGoogleAccount(email: string) {
  const existing = await readStoredGoogleAccounts();
  const normalized = email.toLowerCase();
  const next = existing.filter((a) => a.email.toLowerCase() !== normalized);
  await writeStoredGoogleAccounts(next);
  return next;
}

export async function getValidGoogleAccessToken(
  email: string,
  origin?: string
): Promise<{ accessToken: string; account: StoredGoogleAccount } | null> {
  const accounts = await readStoredGoogleAccounts();
  const normalized = email.toLowerCase();
  const account = accounts.find((a) => a.email.toLowerCase() === normalized);
  if (!account) return null;

  // Still valid for at least 60 seconds
  if (account.expiresAt > Date.now() + 60_000) {
    return { accessToken: account.accessToken, account };
  }

  if (!account.refreshToken) {
    return null;
  }

  const { clientId, clientSecret, configured } = getGoogleOAuthConfig(origin);
  if (!configured) return null;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: account.refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    return null;
  }

  const data = await res.json();
  const updated: StoredGoogleAccount = {
    ...account,
    accessToken: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
  };
  await upsertStoredGoogleAccount(updated);
  return { accessToken: updated.accessToken, account: updated };
}
