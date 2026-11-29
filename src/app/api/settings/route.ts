import { NextRequest, NextResponse } from "next/server";
import {
  getServerEnv,
  maskSecret,
  writeEnvLocalUpdates,
} from "@/lib/env-store";
import {
  getGoogleOAuthConfig,
  readStoredGoogleAccounts,
} from "@/lib/google-oauth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const googleCfg = getGoogleOAuthConfig(origin);
  const accounts = await readStoredGoogleAccounts();

  const firecrawlKey = getServerEnv("FIRECRAWL_API_KEY");
  const geminiKey = getServerEnv("GEMINI_API_KEY");
  const githubToken = getServerEnv("GITHUB_TOKEN");

  return NextResponse.json({
    google: {
      configured: googleCfg.configured,
      clientIdPreview: maskSecret(googleCfg.clientId),
      hasClientSecret: Boolean(googleCfg.clientSecret),
      redirectUri: googleCfg.redirectUri,
      accounts: accounts.map((a) => ({
        email: a.email,
        name: a.name,
        picture: a.picture,
      })),
    },
    env: {
      hasFirecrawlEnv: Boolean(firecrawlKey),
      firecrawlPreview: maskSecret(firecrawlKey),
      hasGeminiEnv: Boolean(geminiKey),
      geminiPreview: maskSecret(geminiKey),
      hasGithubEnv: Boolean(githubToken),
      githubPreview: maskSecret(githubToken),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const updates: Record<string, string> = {};

    if (typeof body.googleClientId === "string" && body.googleClientId.trim()) {
      updates.GOOGLE_CLIENT_ID = body.googleClientId.trim();
    }
    if (
      typeof body.googleClientSecret === "string" &&
      body.googleClientSecret.trim()
    ) {
      updates.GOOGLE_CLIENT_SECRET = body.googleClientSecret.trim();
    }
    if (typeof body.firecrawlApiKey === "string" && body.firecrawlApiKey.trim()) {
      updates.FIRECRAWL_API_KEY = body.firecrawlApiKey.trim();
    }
    if (typeof body.geminiApiKey === "string" && body.geminiApiKey.trim()) {
      updates.GEMINI_API_KEY = body.geminiApiKey.trim();
    }
    if (typeof body.githubToken === "string" && body.githubToken.trim()) {
      updates.GITHUB_TOKEN = body.githubToken.trim();
    }

    if (Object.keys(updates).length > 0) {
      writeEnvLocalUpdates(updates);
    }

    return NextResponse.json({
      ok: true,
      savedKeys: Object.keys(updates),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Không thể lưu cấu hình";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
