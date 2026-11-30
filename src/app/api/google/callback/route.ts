import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  GOOGLE_STATE_COOKIE,
  getGoogleOAuthConfig,
  upsertStoredGoogleAccount,
} from "@/lib/google-oauth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const searchParams = req.nextUrl.searchParams;
  const error = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  cookieStore.delete(GOOGLE_STATE_COOKIE);

  const stateParts = (expectedState || "").split(".");
  const intent = stateParts[1] === "login" ? "login" : "connect";
  const isPopup = stateParts.includes("popup");

  const buildErrorRedirect = (errCode: string) => {
    const url = new URL(isPopup ? "/google-auth-done" : "/", origin);
    url.searchParams.set("google_error", errCode);
    if (!isPopup && intent === "login") url.searchParams.set("intent", "login");
    return NextResponse.redirect(url);
  };

  if (error) {
    return buildErrorRedirect(error);
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return buildErrorRedirect("invalid_state");
  }

  const { clientId, clientSecret, redirectUri, configured } =
    getGoogleOAuthConfig(origin);

  if (!configured) {
    const url = new URL("/", origin);
    url.searchParams.set("google_error", "missing_config");
    return NextResponse.redirect(url);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text().catch(() => "");
      console.error("Google OAuth token exchange failed:", tokenRes.status, errBody);
      const url = new URL("/", origin);
      url.searchParams.set(
        "google_error",
        `token_exchange_failed_${tokenRes.status}`
      );
      return NextResponse.redirect(url);
    }

    const tokenData = await tokenRes.json();
    const accessToken = String(tokenData.access_token || "");
    const refreshToken = tokenData.refresh_token
      ? String(tokenData.refresh_token)
      : undefined;
    const expiresIn = Number(tokenData.expires_in) || 3600;

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userRes.ok) {
      const url = new URL("/", origin);
      url.searchParams.set("google_error", "userinfo_failed");
      return NextResponse.redirect(url);
    }

    const userInfo = await userRes.json();
    const email = String(userInfo.email || "").toLowerCase();
    const name = String(userInfo.name || email.split("@")[0] || "Google User");
    const picture = userInfo.picture ? String(userInfo.picture) : undefined;

    await upsertStoredGoogleAccount({
      email,
      name,
      picture,
      accessToken,
      refreshToken,
      expiresAt: Date.now() + expiresIn * 1000,
      scopes: tokenData.scope ? String(tokenData.scope) : undefined,
    });

    const url = new URL(isPopup ? "/google-auth-done" : "/", origin);
    if (intent === "login") {
      url.searchParams.set("google_login", email);
    } else {
      url.searchParams.set("google_connected", email);
      url.searchParams.set("view", "calendar");
    }
    return NextResponse.redirect(url);
  } catch {
    const url = new URL("/", origin);
    url.searchParams.set("google_error", "oauth_exception");
    return NextResponse.redirect(url);
  }
}
