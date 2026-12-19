import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const CANONICAL_ORIGIN = "https://www.dalboqr.com";

function resolveOrigin(_request: Request): string {
  return CANONICAL_ORIGIN;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function buildRobotsTxt(origin: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /serveur",
    "Disallow: /cuisine",
    "Disallow: /caisse",
    "Disallow: /plateforme",
    "Disallow: /qr",
    "Disallow: /auth",
    "Disallow: /reset-password",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

async function buildSitemapXml(origin: string): Promise<string> {
  const entries: Array<{
    loc: string;
    lastmod?: string | undefined;
    changefreq: string;
    priority: string;
  }> = [
    { loc: `${origin}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${origin}/inscription`, changefreq: "monthly", priority: "0.8" },
  ];

  const supabaseUrl = process.env["SUPABASE_URL"]?.trim().replace(/\/$/, "");
  const supabaseKey = process.env["SUPABASE_PUBLISHABLE_KEY"]?.trim();
  if (supabaseUrl && supabaseKey && supabaseUrl.startsWith("http")) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/restaurants?select=slug,updated_at,boutique_active&statut_abonnement=in.(essai,actif)&limit=500`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          signal: AbortSignal.timeout(2500),
        },
      );
      if (res.ok) {
        const restos = (await res.json()) as Array<{
          slug?: string;
          updated_at?: string;
          boutique_active?: boolean;
        }>;
        for (const r of restos) {
          if (!r.slug) continue;
          const slug = encodeURIComponent(r.slug);
          const lastmod = r.updated_at ? r.updated_at.slice(0, 10) : undefined;
          entries.push({
            loc: `${origin}/r/${slug}`,
            lastmod,
            changefreq: "daily",
            priority: "0.9",
          });
          entries.push({
            loc: `${origin}/r/${slug}/carte`,
            lastmod,
            changefreq: "weekly",
            priority: "0.7",
          });
          if (r.boutique_active) {
            entries.push({
              loc: `${origin}/restaurant/${slug}`,
              lastmod,
              changefreq: "daily",
              priority: "0.8",
            });
          }
        }
      }
    } catch {
      /* Conserver le sitemap minimal si Supabase est inaccessible */
    }
  }

  const urlsXml = entries
    .map((e) => {
      const parts = [
        `<loc>${escapeXml(e.loc)}</loc>`,
        e.lastmod ? `<lastmod>${escapeXml(e.lastmod)}</lastmod>` : "",
        `<changefreq>${e.changefreq}</changefreq>`,
        `<priority>${e.priority}</priority>`,
      ].filter(Boolean);
      return `  <url>${parts.join("")}</url>`;
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlsXml,
    "</urlset>",
    "",
  ].join("\n");
}

const EST_PRODUCTION = process.env["VERCEL"] === "1" || process.env["NODE_ENV"] === "production";

function avecEntetesSecurite(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (EST_PRODUCTION) {
    headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const pathname = new URL(request.url).pathname;
      if (pathname === "/robots.txt") {
        return avecEntetesSecurite(
          new Response(buildRobotsTxt(resolveOrigin(request)), {
            status: 200,
            headers: {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": "public, max-age=3600",
            },
          }),
        );
      }
      if (pathname === "/sitemap.xml") {
        const xml = await buildSitemapXml(resolveOrigin(request));
        return avecEntetesSecurite(
          new Response(xml, {
            status: 200,
            headers: {
              "content-type": "application/xml; charset=utf-8",
              "cache-control": "public, max-age=3600",
            },
          }),
        );
      }

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return avecEntetesSecurite(await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return avecEntetesSecurite(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      );
    }
  },
};
