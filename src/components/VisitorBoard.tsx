import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../assets";

type Visit = {
  ordinal?: number;
  ip?: string;
  country?: string;
  region?: string;
  city?: string;
  isp?: string;
  asn?: number;
};

function browserName(agent: string) {
  if (/MicroMessenger/i.test(agent)) return "微信";
  if (/Edg(?:A|iOS)?\//i.test(agent)) return "Edge";
  if (/Firefox\/|FxiOS\//i.test(agent)) return "Firefox";
  if (/OPR\/|OPiOS\//i.test(agent)) return "Opera";
  if (/SamsungBrowser\//i.test(agent)) return "三星浏览器";
  if (/Chrome\/|CriOS\//i.test(agent)) return "Chrome";
  if (/Safari\//i.test(agent)) return "Safari";
  if (/Android/i.test(agent)) return "Android";
  if (/iPhone|iPad/i.test(agent)) return "iOS";
  return "未知";
}

function regionInfo(visit: Visit) {
  const code = visit.country?.toUpperCase() ?? "";
  if (!/^[A-Z]{2}$/.test(code) || code === "XX") {
    return { flag: "🌐", name: visit.city || visit.region || "未知地区" };
  }
  const flag = Array.from(code, (c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join("");
  const localNames: Record<string, string> = { HK: "香港", MO: "澳门", SG: "新加坡" };
  if (localNames[code]) return { flag, name: localNames[code] };

  const country = typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames("zh-CN", { type: "region" }).of(code) ?? code
    : code;
  const city = (visit.city || visit.region)?.trim();
  return { flag, name: city && city !== country ? `${country} · ${city}` : country };
}

// Count a visible document once, even if React remounts the board or the
// visitor returns from a node page. Reloading creates a new document.
let currentVisit: Promise<Visit> | undefined;

async function loadVisit(): Promise<Visit> {
  const { preview } = window.DStatusTheme.config;
  const live = location.hostname === "tz.zze.cc" || location.hostname === "jbxx.de";
  if (!live) return {};
  const count = !preview?.active && preview?.dataMode !== "mock" && !navigator.webdriver;
  const key = count ? crypto.randomUUID?.() : undefined;
  const options: RequestInit = { credentials: "omit", cache: "no-store" };
  let info: Visit = {};
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch("/_ou/visit", {
        ...options,
        method: key ? "POST" : "GET",
        headers: key ? { "X-OU-Visit": key } : {},
        signal: controller.signal,
      });
      if (response.headers.get("content-type")?.includes("application/json")) {
        info = await response.json();
        if (response.ok || response.status < 500) return info;
      }
    } catch {
      // Reuse the key when the write succeeded but the response was lost.
    } finally {
      window.clearTimeout(timer);
    }
  }
  if (info.ip) return info;
  const trace = await fetch("/cdn-cgi/trace", { ...options, signal: AbortSignal.timeout(3500) });
  const text = await trace.text();
  return { ip: text.match(/^ip=(\S+)/m)?.[1], country: text.match(/^loc=([A-Z]{2})/m)?.[1] };
}

export function VisitorBoard() {
  const [collapsed, setCollapsed] = useState(false);
  const [visit, setVisit] = useState<Visit | null>(null);
  const hideButton = useRef<HTMLButtonElement>(null);
  const reopenButton = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);

  function toggleBoard(nextCollapsed: boolean) {
    moveFocus.current = true;
    setCollapsed(nextCollapsed);
  }

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (collapsed ? reopenButton : hideButton).current?.focus({ preventScroll: true });
  }, [collapsed]);

  useEffect(() => {
    let mounted = true;
    function onVisible() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      currentVisit ??= loadVisit().catch(() => ({}));
      currentVisit.then((result) => {
        if (mounted) setVisit(result);
      });
    }
    document.addEventListener("visibilitychange", onVisible);
    onVisible();
    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const browser = browserName(navigator.userAgent);
  const region = visit ? regionInfo(visit) : null;
  const placeholder = visit ? "暂不可用" : "识别中";
  const ip = visit?.ip || placeholder;
  return (
    <div className="visitor-dock" data-collapsed={collapsed}>
      <aside className="visitor-board" aria-label="访客信息" inert={collapsed}>
        <img className="visitor-board-art" src={assetUrl("visitor-board.png")} alt="" />
        <div className="visitor-board-copy">
          <p className="visitor-welcome" aria-live="polite">
            {visit?.ordinal ? (
              <>您是第 <strong>{visit.ordinal.toLocaleString("zh-CN")}</strong> 个访问本站的朋友</>
            ) : "欢迎来到欧德凯特的探针"}
          </p>
          <div className="visitor-line">
            <span className="visitor-label">IP 地址</span>
            <bdi className={`visitor-value${ip.length > 28 ? " visitor-ip-long" : ""}`} title={ip}>{ip}</bdi>
          </div>
          <div className="visitor-line">
            <span className="visitor-label">运营商</span>
            <span className="visitor-value" title={visit?.isp}>{visit?.isp || placeholder}</span>
            {visit?.asn ? <span className="visitor-asn">AS{visit.asn}</span> : null}
          </div>
          <div className="visitor-line">
            <span className="visitor-label">地区</span>
            {region && <span className="visitor-flag" aria-hidden="true">{region.flag}</span>}
            <span className="visitor-value" title={region?.name}>{region?.name || placeholder}</span>
            <span className="visitor-label">浏览器</span>
            <span>{browser}</span>
          </div>
        </div>
        <button
          type="button"
          className="visitor-board-hide"
          ref={hideButton}
          aria-label="收起访客信息板"
          title="收起"
          onClick={() => toggleBoard(true)}
        >
          −
        </button>
      </aside>
      <button
        ref={reopenButton}
        className="visitor-board-reopen"
        type="button"
        aria-label="展开访客信息"
        inert={!collapsed}
        onClick={() => toggleBoard(false)}
      >
        <img src={assetUrl("visitor-peek.webp")} alt="" width="256" height="256" draggable={false} />
      </button>
    </div>
  );
}
