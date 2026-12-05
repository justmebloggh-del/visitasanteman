import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/utils/rate-limit";

/**
 * Anonymous visit counter. Stores only: today's date, a one-way daily hash, the page path, the device type and the referring
 * site's host name. The IP address and browser string are used to make the hash and then thrown away. No cookie is set.
 */
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|go-http|axios|node-fetch/i;
const SKIP_PATH = /^\/(admin|api|account|partner|login|register|_next)(\/|$)/;

const noContent = () => new NextResponse(null, { status: 204 });

export async function POST(req: NextRequest) {
  if (!supabaseConfigured) return noContent();
  const ua = req.headers.get("user-agent") ?? "";
  // Respect Do Not Track and Global Privacy Control, and ignore robots.
  if (!ua || BOT.test(ua) || req.headers.get("dnt") === "1" || req.headers.get("sec-gpc") === "1") return noContent();

  let body: { path?: unknown; ref?: unknown };
  try { body = await req.json(); } catch { return noContent(); }
  const path = typeof body.path === "string" ? body.path.split(/[?#]/)[0] : "";
  if (!path.startsWith("/") || path.length > 300 || SKIP_PATH.test(path)) return noContent();

  if (!(await rateLimit("visit", 120, 60_000))) return noContent();

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.VISIT_HASH_SECRET || process.env.NEXT_PUBLIC_SUPABASE_URL || "visitasanteman";
  const hash = createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);
  const device = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";

  let source: string | null = null;
  if (typeof body.ref === "string" && body.ref) {
    try {
      const h = new URL(body.ref).hostname.replace(/^www\./, "");
      const own = (req.headers.get("host") ?? "").replace(/^www\./, "");
      if (h && h !== own) source = h.slice(0, 120);
    } catch { /* not a URL: no source */ }
  }

  await createPublicClient().rpc("record_site_visit", { p_hash: hash, p_path: path, p_device: device, p_source: source });
  return noContent();
}
