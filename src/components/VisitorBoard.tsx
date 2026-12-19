import { useLayoutEffect, useRef, useState } from "react";
import { assetUrl } from "../assets";
import { useConfig } from "../sdk";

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
  const cfg = useConfig();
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

  const browser = browserName(navigator.userAgent);
  return (
    <div className="visitor-dock" data-collapsed={collapsed}>
      <aside className="visitor-board" aria-label="站点欢迎板" inert={collapsed}>
        <img className="visitor-board-art" src={assetUrl("visitor-board.png")} alt="" />
        <div className="visitor-board-copy">
          <p className="visitor-welcome">欢迎来访</p>
          <p className="visitor-site-name" title={cfg.site.name}>{cfg.site.name || "本站"}</p>
          <div className="visitor-line">
            <span className="visitor-label">浏览器</span>
            <span className="visitor-value">{browser}</span>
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
