const hosts = new Set(["tz.zze.cc", "jbxx.de"]);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function reply(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Cloudflare-CDN-Cache-Control": "no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function network(request) {
  const cf = request.cf ?? {};
  return {
    ip: request.headers.get("CF-Connecting-IP"),
    country: cf.country,
    region: cf.region,
    city: cf.city,
    asn: cf.asn,
    isp: cf.asOrganization,
  };
}

async function register(db, host, key) {
  // SQLite assigns a rowid only to a new visit. A retry always reads its own
  // ordinal, even when another visitor has opened the site in the meantime.
  const [, result] = await db.batch([
    db.prepare(`INSERT INTO visits (event_key, host)
                SELECT ?, ? WHERE (SELECT COUNT(*) FROM baseline WHERE host IN ('tz.zze.cc','jbxx.de')) = 2
                ON CONFLICT(event_key) DO NOTHING`)
      .bind(key, host),
    db.prepare("SELECT id + (SELECT SUM(visits) FROM baseline) AS ordinal FROM visits WHERE event_key = ? AND host = ?")
      .bind(key, host),
  ]);
  return result.results[0]?.ordinal;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol !== "https:" || !hosts.has(url.hostname) || url.pathname !== "/_ou/visit") {
      return reply({}, 404);
    }
    const headers = request.headers;
    const origin = headers.get("Origin");
    const site = headers.get("Sec-Fetch-Site");
    if ((site && site !== "same-origin" && site !== "none") ||
        (origin && origin !== url.origin && !(origin === "null" && site === "same-origin"))) {
      return reply({}, 403);
    }
    const info = network(request);
    if (request.method === "GET") return reply(info);
    if (request.method !== "POST") return reply({}, 405);
    if (site !== "same-origin" && origin !== url.origin) return reply({}, 403);
    const key = headers.get("X-OU-Visit");
    if (!key || !uuid.test(key) || (request.body && headers.get("Content-Length") !== "0")) {
      return reply({}, 400);
    }

    const agent = headers.get("User-Agent") ?? "";
    if (!agent || /bot\b|spider|crawler|headless|curl\/|wget\/|preview\b/i.test(agent) ||
        request.cf?.botManagement?.verifiedBot || /prefetch|prerender/i.test(headers.get("Sec-Purpose") ?? "")) {
      return reply(info);
    }

    try {
      const ordinal = await register(env.DB, url.hostname, key.toLowerCase());
      if (!ordinal) return reply(info, 409);
      return reply({ ...info, ordinal });
    } catch {
      return reply(info, 503);
    }
  },
};
