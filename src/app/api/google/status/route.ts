import { NextRequest, NextResponse } from "next/server";
import {
  getGoogleOAuthConfig,
  readStoredGoogleAccounts,
} from "@/lib/google-oauth";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const { configured, redirectUri } = getGoogleOAuthConfig(origin);
  const accounts = await readStoredGoogleAccounts();

  return NextResponse.json({
    configured,
    redirectUri,
    accounts: accounts.map((a) => ({
      email: a.email,
      name: a.name,
      picture: a.picture,
      connected: true,
    })),
  });
}
