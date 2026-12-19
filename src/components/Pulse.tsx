import { Pond } from "./Pond";
import { LineHistory } from "./LineHistory";
import { Lens } from "./Lens";
import {
  memo,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Activity,
  CloudDownload,
  CloudUpload,
  Layers,
  Server,
  CalendarClock,
  Cpu,
  MemoryStick,
  HardDrive,
  Waves,
  Clover,
} from "lucide-react";
import { getSdk, useConfig, RegionIcon, NumCell, useStore } from "../sdk";
import { captureNodeOrigin, nodeTravelClass } from "../nodeMotion";
import { assetUrl } from "../assets";
import type { OverviewValue, NodeView, NetworkView } from "../dstatus-theme";

// Shared observer keeps the expensive card subtree dormant beyond the next row.
const observers = new Map<Element, (v: boolean) => void>();
let observer: IntersectionObserver | undefined;
export function Near({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, set] = useState(true);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    observer ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) observers.get(e.target)?.(e.isIntersecting);
      },
      { rootMargin: "360px 0px" },
    );
    const el = ref.current!;
    observers.set(el, set);
    observer.observe(el);
    return () => {
      observer?.unobserve(el);
      observers.delete(el);
    };
  }, []);
  const [focus, setFocus] = useState(false);
  const last = useRef(children);
  useLayoutEffect(() => {
    if (visible || focus) last.current = children;
  }, [children, visible, focus]);
  return (
    <div
      ref={ref}
      className="pulse-cell"
      data-seen={visible}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
    >
      {visible || focus ? children : last.current}
    </div>
  );
}
export function PulseOverview({ ov }: { ov: OverviewValue }) {
  const ds = getSdk(),
    fm = ds.format,
    cfg = useConfig(),
    q = useStore(ds.homeQuery);
  return (
    <div className="pulse-summary">
      {cfg.home.nodesEnabled && (
        <div className="lagoon">
          <div className="glass vital">
            <Lens enabled={cfg.themeSettings?.lightweight !== true} />
            <div>
              <span>
                <Server />
                全站在线
              </span>
              <strong>
                {ov.online} <small>/ {ov.total}</small>
              </strong>
            </div>
            <div>
              <span>
                <CloudDownload />
                实时下载
              </span>
              <NumCell value={fm.speed(ov.speed.in)} align="left" />
            </div>
            <div>
              <span>
                <CloudUpload />
                实时上传
              </span>
              <NumCell value={fm.speed(ov.speed.out)} align="left" />
            </div>
            <div>
              <span>
                <Layers />
                今日流量
              </span>
              <NumCell value={fm.bytes(ov.todayTraffic.used)} align="left" />
            </div>
          </div>
          <Pond lite={cfg.themeSettings?.lightweight === true} />
        </div>
      )}
      <div className="pulse-actions ds-no-scrollbar">
        {cfg.home.nodesEnabled && (
          <>
            <button
              disabled={!ov.offline && q.status !== "offline"}
              aria-pressed={q.status === "offline"}
              onClick={() =>
                ds.homeQuery.set({
                  status: q.status === "offline" ? "all" : "offline",
                  health: [],
                })
              }
            >
              <i className={ov.offline ? "bad" : "good"} />
              {ov.offline ? `离线 ${ov.offline}` : "全部在线"}
            </button>
            {cfg.home.fields.expireTime && (
              <button
                aria-pressed={q.expiry === "within7d"}
                onClick={() =>
                  ds.homeQuery.set({
                    expiry: q.expiry === "within7d" ? "all" : "within7d",
                  })
                }
              >
                <CalendarClock size={15} />7 天内到期 {ov.expiryCounts.within7d}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
const icons = { CPU: Cpu, 内存: MemoryStick, 硬盘: HardDrive, 流量: Waves };
const Meter = memo(function Meter({
  label,
  n,
  unlimited = false,
}: {
  label: keyof typeof icons;
  n: number | null | undefined;
  unlimited?: boolean;
}) {
  const Icon = icons[label];
  const width = Math.max(0, Math.min(100, n ?? 0));
  return (
    <div
      className="pool-meter"
      data-meter={label}
      data-level={width >= 95 ? "high" : width >= 80 ? "warm" : "normal"}
    >
      <span>
        <Icon size={14} />
        {label}
      </span>
      <strong>
        {unlimited
          ? "不限量"
          : n == null
            ? "—"
            : <NumCell value={getSdk().format.percent(n)} pulse />}
      </strong>
      {n != null && !unlimited && (
        <div
          className="stream"
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={width}
        >
          <div className="flow" style={{ transform: `scaleX(${width / 100})` }}>
            <i />
          </div>
          {label === "流量" && (
            <img
              className="traffic-crawler"
              src={assetUrl("stickers/naiwa-crawler.gif")}
              alt=""
              aria-hidden="true"
              style={{ left: `${width}%` }}
            />
          )}
        </div>
      )}
    </div>
  );
});
export const PulseCard = memo(function PulseCard({
  node: n,
  net,
  pin,
  onPin,
  isp,
  recoveredAt,
}: {
  node: NodeView;
  net?: NetworkView;
  pin: boolean;
  onPin: (id: string) => void;
  isp: boolean;
  recoveredAt?: number;
}) {
  const ds = getSdk(),
    fm = ds.format,
    cfg = useConfig(),
    f = cfg.home.fields,
    t = n.traffic;
  const unlimited = t.readState === "ok" && t.unlimited === true;
  const url =
    n.detailAvailability === "ok" && cfg.pages.includes("node")
      ? ds.router.href("node", { sid: n.sid })
      : undefined;
  const reason = n.health.reasons
    .map((v) => fm.healthReason(v).text)
    .join(" · ");
  const showNet =
    cfg.home.networkHasTargets &&
    net?.availability === "ok" &&
    (f.latency || f.packetLoss);
  const tcpUnresponsive = Boolean(
    showNet &&
      (net?.unresponsive === true ||
        net?.isps?.some(
          (line) => line.targetCount > 0 && line.unresponsive === true,
        )),
  );
  const offlineVisual = !n.online || tcpUnresponsive;
  const statusLabel = !n.online ? "离线" : tcpUnresponsive ? "线路无响应" : "在线";
  const flash = useRef<HTMLSpanElement>(null);
  const lastStatus = useRef(statusLabel + ":" + n.health.level);
  useEffect(() => {
    const status = statusLabel + ":" + n.health.level;
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    if (document.visibilityState !== "visible" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches || cfg.themeSettings?.lightweight === true) return;
    const animation = flash.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 680, easing: "ease-out" });
    return () => animation?.cancel();
  }, [statusLabel, n.health.level, cfg.themeSettings?.lightweight]);
  const celebrating = !offlineVisual && recoveredAt !== undefined && Date.now() - recoveredAt < 1800;
  return (
    <article className="glass pulse-card" data-node-sid={n.sid} data-offline={offlineVisual}>
      <span ref={flash} className="card-status-flash" aria-hidden="true" />
      {celebrating && (
        <div className="node-recovery" key={recoveredAt} role="status">
          <img src={assetUrl("stickers/naiwa-salute-still.webp")} alt="" width={32} height={32} />
          已恢复在线
        </div>
      )}
      <div className="identity">
        <div className={nodeTravelClass(n.sid)}>
          <i className={offlineVisual ? "bad" : "good"} aria-hidden="true" />
          <RegionIcon region={n.region} size="md" title={fm.region(n.region, "short").text} />
          <a href={url} title={n.name} onClick={url ? (event) => captureNodeOrigin(event, n.sid) : undefined}>
            {n.name}
          </a>
        </div>
        <button
          aria-label={pin ? "取消置顶" : "置顶"}
          aria-pressed={pin}
          onClick={() => onPin(n.sid)}
        >
          <Clover size={18} fill={pin ? "currentColor" : "none"} />
        </button>
      </div>
      <div className={`subline${offlineVisual ? " has-offline-visual" : ""}`}>
        <span className="node-status-label">{statusLabel}</span>
        <span className="card-location" title={fm.region(n.region).text}>
          {fm.region(n.region, "short").text}
        </span>
        {offlineVisual ? (
          <img
            className="offline-naiwa"
            src={assetUrl("stickers/naiwa-card-fainted.webp")}
            alt=""
            aria-hidden="true"
            loading="lazy"
            width={54}
            height={54}
          />
        ) : (
          <>
            <span>
              {[
                n.protocol && fm.protocol(n.protocol).text,
                f.uptime && n.uptime != null &&
                  `运行 ${fm.uptime(n.uptime, { style: "home" }).text}`,
              ].filter(Boolean).join(" · ")}
            </span>
            {n.health.level !== "ok" && (
              <span title={reason} className={`node-health ${n.health.level}`}>
                {n.health.level === "warn" ? "注意" : "异常"}
              </span>
            )}
          </>
        )}
      </div>
      <div className="card-specs" aria-label="节点规格">
        {f.resourceValues && <>
          <span title="CPU 核心数"><Cpu size={12} aria-hidden="true" />{fm.count(n.cpu.cores).text} 核</span>
          <span title="内存容量"><MemoryStick size={12} aria-hidden="true" />{fm.bytes(n.memory?.total).text}</span>
          <span title="主列表磁盘容量"><HardDrive size={12} aria-hidden="true" />{fm.bytes(n.fullestDisk ? n.fullestDisk.total : n.disk?.total).text}</span>
        </>}
      </div>
      <div className="meters">
        <Meter label="CPU" n={n.cpu?.usage} />
        <Meter label="内存" n={n.memory?.usage} />
        <Meter label="硬盘" n={n.fullestDisk?.percent ?? n.disk?.usage} />
        <Meter
          label="流量"
          n={t.readState === "ok" ? t.usage : null}
          unlimited={unlimited}
        />
      </div>
      <div className="rates">
        <span>
          <ArrowDown />
          <small>下载</small>
          <NumCell value={fm.speed(n.net.inSpeed)} pulse />
        </span>
        <span>
          <ArrowUp />
          <small>上传</small>
          <NumCell value={fm.speed(n.net.outSpeed)} pulse />
        </span>
      </div>
      <div className="latency">
        {showNet ? (
          <>
            {f.latency && (
              <span>
                <Activity size={14} />{" "}
                {net.unresponsive ? "无响应" : fm.latency(net.latencyMs).text}
              </span>
            )}
            {f.packetLoss && (
              <span>
                丢包 {net.unresponsive ? "—" : fm.loss(net.lossPct).text}
              </span>
            )}
          </>
        ) : (
          <span>{n.groups.map((g) => g.name).join(" · ")}</span>
        )}
        {f.expireTime && n.expiry.state !== "unset" && (
          <span>
            {fm
              .expiry(n.expiry, "remaining")
              .text.replace(/^(\d+天)$/, "余 $1")}
          </span>
        )}
      </div>
      {isp && (
        <div className="card-line-slot">
          {showNet && net.isps.length > 0
            ? <LineHistory lines={net.isps} />
            : <p className="card-line-empty">暂无三网线路数据</p>}
        </div>
      )}
      <div className="card-traffic" data-hot={t.usage != null && t.usage >= 90 && !unlimited}>
        {t.readState === "ok" ? (
          <dl className="card-traffic-stats">
            <div>
              <dt>已用流量</dt>
              <dd className="card-traffic-used"><NumCell value={fm.bytes(t.used, t.unitBase)} align="left" pulse /></dd>
            </div>
            {unlimited ? (
              <div className="card-traffic-unlimited">
                <dt className="sr-only">流量额度</dt>
                <dd>不限量</dd>
              </div>
            ) : t.limit != null ? (
              <div className="card-traffic-limit">
                <dt>流量额度</dt>
                <dd><NumCell value={fm.bytes(t.limit, t.unitBase)} align="left" /></dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <span className="card-traffic-state">{fm.trafficState(t).text}</span>
        )}
        {unlimited && (
          <span className="card-traffic-salute">
            <img src={assetUrl("stickers/naiwa-card-salute.webp")} alt="" loading="lazy" width={192} height={192} />
          </span>
        )}
      </div>
    </article>
  );
});
