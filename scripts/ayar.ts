import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Ortam } from "../api/leads.ts";

/** .dev.vars dosyasını ve ortam değişkenlerini okur; ortam değişkeni önceliklidir. */
export function ayarOku(): Ortam {
  const o: Record<string, string> = {};
  try { for (const s of readFileSync(join(import.meta.dirname, "..", ".dev.vars"), "utf8").split("\n")) { const m = s.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/); if (m) o[m[1]] = m[2]; } } catch { /* dosya yoksa yalnızca ortam */ }
  for (const k of ["CHOBI_API_KEY", "CHOBI_API_BASE_URL", "ALLOWED_ORIGINS"]) if (process.env[k]) o[k] = process.env[k]!;
  return o;
}
