import fs from "fs";
import path from "path";

const ENV_LOCAL_PATH = path.join(process.cwd(), ".env.local");

export function readEnvLocalMap(): Record<string, string> {
  const map: Record<string, string> = {};
  try {
    if (!fs.existsSync(ENV_LOCAL_PATH)) return map;
    const raw = fs.readFileSync(ENV_LOCAL_PATH, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      map[key] = val;
    }
  } catch {
    // ignore
  }
  return map;
}

export function getServerEnv(key: string): string {
  const fromProc = (process.env[key] || "").trim();
  if (fromProc) return fromProc;
  const localMap = readEnvLocalMap();
  return (localMap[key] || "").trim();
}

export function writeEnvLocalUpdates(updates: Record<string, string>) {
  const existing = readEnvLocalMap();
  const merged: Record<string, string> = { ...existing };

  for (const [k, v] of Object.entries(updates)) {
    const trimmed = v.trim();
    if (trimmed) {
      merged[k] = trimmed;
      process.env[k] = trimmed;
    }
  }

  const lines = Object.entries(merged).map(([k, v]) => {
    const safeVal = /[\s#"'$]/.test(v) ? `"${v.replace(/"/g, '\\"')}"` : v;
    return `${k}=${safeVal}`;
  });

  fs.writeFileSync(ENV_LOCAL_PATH, lines.join("\n") + "\n", "utf8");
}

export function maskSecret(val: string): string {
  if (!val) return "";
  if (val.length <= 8) return "••••••••";
  return `${val.slice(0, 4)}••••${val.slice(-4)}`;
}
