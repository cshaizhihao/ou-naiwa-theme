import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../assets";
import { useConfig, useThemeSettings } from "../sdk";
import { loadVisitorNetwork, type VisitorNetwork } from "../visitorNetwork";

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

export function VisitorBoard() {
  const [collapsed, setCollapsed] = useState(false);
  const [network, setNetwork] = useState<VisitorNetwork | null>(null);
  const [loading, setLoading] = useState(true);
  const cfg = useConfig();
  const { showVisitorNetwork } = useThemeSettings();
  const hideButton = useRef<HTMLButtonElement>(null);
  const reopenButton = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!showVisitorNetwork) return;
    let active = true;
    loadVisitorNetwork().then((value) => {
      if (active) {
        setNetwork(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [showVisitorNetwork]);

  function toggleBoard(nextCollapsed: boolean) {
    moveFocus.current = true;
    setCollapsed(nextCollapsed);
  }

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (collapsed ? reopenButton : hideButton).current?.focus({ preventScroll: true });
  }, [collapsed]);

  const browser = browserName(navigator.userAgent);
  const unavailable = loading ? "获取中…" : "暂不可用";
  const organization = network
    ? [network.asn, network.organization].filter(Boolean).join(" · ") || "未知"
    : unavailable;
  return (
    <div className="visitor-dock" data-collapsed={collapsed}>
      <aside className="visitor-board" aria-label="站点欢迎板" inert={collapsed}>
        <img className="visitor-board-art" src={assetUrl("visitor-board.png")} alt="" />
        <div className="visitor-board-copy" data-network={showVisitorNetwork}>
          <p className="visitor-welcome" title={network?.location || cfg.site.name}>
            {showVisitorNetwork && network ? <>
              欢迎您，来自 <span className="visitor-flag">{network.flag}</span> {network.location} 的朋友
            </> : `欢迎来访 · ${cfg.site.name || "本站"}`}
          </p>
          {showVisitorNetwork && <>
            <div className="visitor-line">
              <span className="visitor-label">您的 IP</span>
              <span className={`visitor-value${network?.ip.includes(":") ? " visitor-ip-long" : ""}`}>
                {network?.ip || unavailable}
              </span>
            </div>
            <div className="visitor-line">
              <span className="visitor-label">网络</span>
              <span className="visitor-value visitor-asn" title={organization}>{organization}</span>
            </div>
          </>}
          <div className="visitor-line">
            <span className="visitor-label">浏览器</span>
            <span className="visitor-value">{browser}</span>
            {showVisitorNetwork && <a className="visitor-source" href="https://ip.sb/" target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" title="当前公网 IP 及归属信息由 IP.SB 提供，不进行访问计数">IP.SB</a>}
          </div>
        </div>
        <button
          type="button"
          className="visitor-board-hide"
          ref={hideButton}
          aria-label="收起站点欢迎板"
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
        aria-label="展开站点欢迎板"
        inert={!collapsed}
        onClick={() => toggleBoard(false)}
      >
        <img src={assetUrl("visitor-peek.webp")} alt="" width="256" height="256" draggable={false} />
      </button>
    </div>
  );
}
