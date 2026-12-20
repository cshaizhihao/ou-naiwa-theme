/** Optional, disclosed IP.SB lookup. Nothing is sent to the DStatus host or stored. */
export interface VisitorNetwork {
  ip: string;
  location: string;
  flag: string;
  asn: string;
  organization: string;
}

const ENDPOINT = "https://api.ip.sb/geoip";
let lookup: Promise<VisitorNetwork | null> | undefined;

function text(value: unknown, limit = 120): string {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, limit)
    : "";
}

function validIp(value: string): boolean {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split(".").every((part) => Number(part) <= 255);
  }
  if (!value.includes(":") || !/^[a-f\d:.]+$/i.test(value)) return false;
  try {
    return new URL(`https://[${value}]/`).hostname.startsWith("[");
  } catch {
    return false;
  }
}

function normalize(data: unknown): VisitorNetwork | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const raw = data as Record<string, unknown>;
  const ip = text(raw.ip, 45);
  if (!validIp(ip)) return null;

  const code = text(raw.country_code, 2).toUpperCase();
  const hasCountryCode = /^[A-Z]{2}$/.test(code);
  const sourceCountry = text(raw.country, 60);
  let country = sourceCountry;
  if (hasCountryCode) {
    try {
      country = new Intl.DisplayNames(["zh-CN"], { type: "region" }).of(code) || country;
    } catch { /* Retain the provider's country name on older browsers. */ }
  }
  const subdivisions = [text(raw.region, 60), text(raw.city, 60)]
    .filter((place) => place && ![country, sourceCountry].some((name) => name.toLowerCase() === place.toLowerCase()));
  const places = [country, ...subdivisions].filter(Boolean);
  const location = [...new Set(places)].join(" · ");
  const number = typeof raw.asn === "number" ? raw.asn
    : typeof raw.asn === "string" && /^(?:AS)?\d+$/i.test(raw.asn)
      ? Number(raw.asn.replace(/^AS/i, "")) : NaN;

  return {
    ip,
    location: location || "地区未知",
    flag: hasCountryCode
      ? String.fromCodePoint(...Array.from(code, (letter) => letter.charCodeAt(0) + 127397))
      : "",
    asn: Number.isInteger(number) && number > 0 && number <= 4294967295 ? `AS${number}` : "",
    organization: text(raw.asn_organization) || text(raw.isp) || text(raw.organization)
  };
}

async function requestNetwork(): Promise<VisitorNetwork | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(ENDPOINT, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      redirect: "error",
      signal: controller.signal
    });
    if (!response.ok || !response.body) return null;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    let body = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16384) return null;
        body += decoder.decode(value, { stream: true });
      }
      return normalize(JSON.parse(body + decoder.decode()));
    } finally {
      await reader.cancel().catch(() => undefined);
    }
  } catch {
    // Offline, CORS/CSP, throttling, timeout and malformed data share a quiet fallback.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Share one request per document, including StrictMode remounts and route returns. */
export function loadVisitorNetwork(): Promise<VisitorNetwork | null> {
  return lookup ??= requestNetwork();
}
