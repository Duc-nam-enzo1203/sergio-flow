import { NextRequest, NextResponse } from "next/server";
import { removeStoredGoogleAccount } from "@/lib/google-oauth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Thiếu email." }, { status: 400 });
    }
    const remaining = await removeStoredGoogleAccount(email);
    return NextResponse.json({
      ok: true,
      accounts: remaining.map((a) => ({
        email: a.email,
        name: a.name,
        picture: a.picture,
        connected: true,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi ngắt kết nối";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
