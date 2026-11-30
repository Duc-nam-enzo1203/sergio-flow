import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  GOOGLE_SCOPES,
  GOOGLE_STATE_COOKIE,
  getGoogleOAuthConfig,
} from "@/lib/google-oauth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const intent = req.nextUrl.searchParams.get("intent") === "login" ? "login" : "connect";
  const isPopup = req.nextUrl.searchParams.get("popup") === "1";
  const { clientId, redirectUri, configured } = getGoogleOAuthConfig(origin);

  if (!configured) {
    if (isPopup) {
      const url = new URL("/google-auth-done", origin);
      url.searchParams.set("google_error", "missing_config");
      return NextResponse.redirect(url);
    }
    const url = new URL("/", origin);
    url.searchParams.set("google_error", "missing_config");
    if (intent === "login") url.searchParams.set("intent", "login");
    return NextResponse.redirect(url);
  }

  const nonce = crypto.randomBytes(16).toString("hex");
  const state = `${nonce}.${intent}${isPopup ? ".popup" : ""}`;
  const cookieStore = await cookies();
  cookieStore.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", GOOGLE_SCOPES);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("include_granted_scopes", "true");
  authUrl.searchParams.set("prompt", "consent select_account");
  authUrl.searchParams.set("state", state);

  return NextResponse.redirect(authUrl);
}
