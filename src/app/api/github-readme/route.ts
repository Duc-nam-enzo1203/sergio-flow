import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const fullName = req.nextUrl.searchParams.get("fullName")?.trim() || "";
  if (!fullName || !fullName.includes("/")) {
    return NextResponse.json(
      { ok: false, error: "Thiếu fullName (owner/repo)." },
      { status: 400 }
    );
  }

  const [owner, name] = fullName.split("/");
  const candidates = [
    `https://raw.githubusercontent.com/${owner}/${name}/HEAD/README.md`,
    `https://raw.githubusercontent.com/${owner}/${name}/main/README.md`,
    `https://raw.githubusercontent.com/${owner}/${name}/master/README.md`,
    `https://raw.githubusercontent.com/${owner}/${name}/HEAD/readme.md`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Sergio-Flow" },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const readme = await res.text();
        if (readme.trim().length > 0) {
          return NextResponse.json({ ok: true, fullName, readme });
        }
      }
    } catch {
      // try next branch/filename
    }
  }

  return NextResponse.json(
    { ok: false, error: `Không tìm thấy file README.md cho ${fullName}.` },
    { status: 404 }
  );
}
