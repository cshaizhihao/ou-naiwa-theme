import { useEffect, useRef, useState } from "react";
import type { Formatted, HomeQueryValue, OverviewValue, SortKey } from "../dstatus-theme";
import { getSdk, MetricBar, NumCell, useConfig, useResource, useStore } from "../sdk";
import { RegionFilterStrip, WorldMapPanel } from "./WorldMapPanel";

interface SpeedSample {
  t: number;
  inBps: number;
  outBps: number;
}

/** 走势横轴固定 30 格，一次推送占一格：先从左往右画满，之后整体左移，线不会被反复拉伸 */
const TREND_SLOTS = 30;
/** 超过这么久没有新数据（切到别的页、断线），回来后重新画，不把前后两段硬连成一条线 */
const TREND_GAP_MS = 20_000;
const TREND_W = 120;
const TREND_H = 28;

/** 模块级缓冲：短暂切页返回时保留走势，只记真实推送，不造历史 */
const trend = { samples: [] as SpeedSample[], ceiling: 0 };

function recordSpeed(inBps: number | null, outBps: number | null) {
  if (inBps !== null || outBps !== null) {
    const now = Date.now();
    const next = { t: now, inBps: Math.max(0, inBps ?? 0), outBps: Math.max(0, outBps ?? 0) };
    const last = trend.samples[trend.samples.length - 1];
    if (last && now - last.t > TREND_GAP_MS) trend.samples.length = 0;
    if (last && now - last.t < 900) trend.samples[trend.samples.length - 1] = next;
    else trend.samples.push(next);
    if (trend.samples.length > TREND_SLOTS) trend.samples.shift();

    // 纵轴从 0 起、上下行共用一个量程；只在峰值顶破或回落到四成以下时换档，平稳时线不上下乱跳
    let peak = 0;
    for (const s of trend.samples) peak = Math.max(peak, s.inBps, s.outBps);
    if (peak > trend.ceiling || peak < trend.ceiling * 0.4) trend.ceiling = peak * 1.25;
  }
  return { samples: [...trend.samples], ceiling: trend.ceiling || 1 };
}

/** 同步读取并监听媒体查询，避免不同宽度间切换时产生闪跳 */
function useMediaMatch(query: string, fallback = false): boolean {
  const [matched, setMatched] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : fallback
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(query);
    setMatched(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatched(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matched;
}

const TILE_LABEL = "h-4 truncate text-[11px] leading-4 text-zinc-500 dark:text-zinc-400";
const TILE_SUB = "mt-1.5 flex items-start gap-x-2 text-xs leading-4 tabular-nums";

/** 首排主数字：数字立住焦点，单位柔和退后 */
function HeroNumber({
  value,
  size = "hero",
  accentClass = "text-zinc-950 dark:text-zinc-50"
}: {
  value: Pick<Formatted, "num" | "unit" | "fullText">;
  size?: "hero" | "xl" | "compact" | "xs";
  accentClass?: string;
}) {
  const numClass =
    size === "xl"
      ? "text-[30px] lg:text-[34px] font-semibold tracking-tight leading-none"
      : size === "compact"
        ? "text-[21px] sm:text-2xl font-semibold tracking-tight leading-none"
        : size === "xs"
          ? "text-[18.5px] font-semibold tracking-tight leading-none"
          : "text-2xl sm:text-[30px] font-semibold tracking-tight leading-none";
  const unitClass =
    size === "compact" || size === "xs"
      ? "ml-0.5 text-[10px] sm:text-[11px] font-normal text-zinc-400 dark:text-zinc-500"
      : "ml-1 text-xs sm:text-[13px] font-normal text-zinc-400 dark:text-zinc-500";

  return (
    <span
      className={`inline-flex items-baseline tabular-nums whitespace-nowrap ${accentClass}`}
      title={value.fullText}
    >
      <span className={numClass}>{value.num}</span>
      {value.unit && <span className={unitClass}>{value.unit}</span>}
    </span>
  );
}

/** 贴在数字下方的迷你走势：单色细线，末端一个点标出「现在」，悬停读历史值；不足两个点时什么都不画 */
function TrendLine({
  values,
  ceiling,
  live,
  hoverIdx,
  onHoverIdx
}: {
  values: number[];
  ceiling: number;
  live: boolean;
  hoverIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
}) {
  const ds = getSdk();
  const plotRef = useRef<HTMLDivElement>(null);
  const n = values.length;
  const xPct = (i: number) => (i / (TREND_SLOTS - 1)) * 100;
  const yPct = (v: number) => (1 - Math.min(1, v / ceiling)) * 100;

  const padded: Array<number | null> = [
    ...values,
    ...new Array<null>(Math.max(0, TREND_SLOTS - n)).fill(null)
  ];
  const line =
    n >= 2 ? ds.sparkline(padded, { width: TREND_W, height: TREND_H, min: 0, max: ceiling }) : "";
  const markIdx = hoverIdx !== null && hoverIdx < n ? hoverIdx : n - 1;
  const scrubbing = markIdx !== n - 1;

  return (
    <div
      role="img"
      aria-label="速率变化趋势"
      className="h-full w-full max-w-[220px]"
      onMouseMove={(e) => {
        const rect = plotRef.current?.getBoundingClientRect();
        if (!rect || !line) return;
        const idx = Math.round(((e.clientX - rect.left) / rect.width) * (TREND_SLOTS - 1));
        onHoverIdx(Math.max(0, Math.min(n - 1, idx)));
      }}
      onMouseLeave={() => onHoverIdx(null)}
    >
      <div ref={plotRef} className="relative mx-1 h-full text-zinc-700 dark:text-zinc-300">
        <svg
          viewBox={`0 0 ${TREND_W} ${TREND_H}`}
          preserveAspectRatio="none"
          className="block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {line && (
            <path
              d={line}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {line && scrubbing && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-zinc-300 dark:bg-zinc-700"
            style={{ left: `${xPct(markIdx)}%` }}
          />
        )}
        {line && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white dark:ring-zinc-950 ${
              scrubbing
                ? "bg-zinc-900 dark:bg-zinc-100"
                : live
                  ? "bg-emerald-500"
                  : "bg-zinc-400 dark:bg-zinc-600"
            }`}
            style={{ left: `${xPct(markIdx)}%`, top: `${yPct(values[markIdx])}%` }}
          />
        )}
      </div>
    </div>
  );
}

/** 实时下行、上行两格：桌面双翼带可交互走势线；平板与移动区收紧为清晰无挤数值 */
function SpeedTiles({
  speed,
  live,
  align = "left",
  compact = false,
  compactSize = "compact",
  xl = false
}: {
  speed: OverviewValue["speed"];
  live: boolean;
  align?: "left" | "right";
  compact?: boolean;
  compactSize?: "compact" | "xs";
  xl?: boolean;
}) {
  const fm = getSdk().format;
  const [{ samples: recorded, ceiling }, setTrend] = useState(() =>
    recordSpeed(speed.in, speed.out)
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    setTrend(recordSpeed(speed.in, speed.out));
  }, [speed.in, speed.out]);

  const samples = speed.in === null && speed.out === null ? [] : recorded;
  const latest = samples[samples.length - 1];
  const at = hoverIdx !== null && hoverIdx < samples.length - 1 ? samples[hoverIdx] : null;
  const ago = at && latest ? `${fm.duration(Math.round((latest.t - at.t) / 1000)).text}前` : "";

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <div className="min-w-0">
          <div className={TILE_LABEL}>↓ 下行</div>
          <div className="mt-0.5">
            <HeroNumber value={fm.speed(speed.in)} size={compactSize} />
          </div>
        </div>
        <div className="min-w-0">
          <div className={TILE_LABEL}>↑ 上行</div>
          <div className="mt-0.5">
            <HeroNumber value={fm.speed(speed.out)} size={compactSize} />
          </div>
        </div>
      </div>
    );
  }

  const tiles = [
    {
      key: "in",
      label: at ? `↓ 下行 · ${ago}` : "↓ 实时下行",
      value: at ? at.inBps : speed.in,
      values: samples.map((s) => s.inBps)
    },
    {
      key: "out",
      label: at ? `↑ 上行 · ${ago}` : "↑ 实时上行",
      value: at ? at.outBps : speed.out,
      values: samples.map((s) => s.outBps)
    }
  ];

  const isRight = align === "right";

  return (
    <>
      {tiles.map((tile) => (
        <div
          key={tile.key}
          className={`min-w-0 w-full ${isRight ? "flex flex-col items-end text-right" : ""}`}
        >
          <div className={TILE_LABEL}>{tile.label}</div>
          <div className="mt-1.5">
            <HeroNumber value={fm.speed(tile.value)} size={xl ? "xl" : "hero"} />
          </div>
          <div className={`mt-1.5 h-7 ${isRight ? "w-36 xl:w-44" : "w-full max-w-[220px]"}`}>
            <TrendLine
              values={tile.values}
              ceiling={ceiling}
              live={live}
              hoverIdx={hoverIdx}
              onHoverIdx={setHoverIdx}
            />
          </div>
        </div>
      ))}
    </>
  );
}

/**
 * 首页概况（方案 C · 全宽度自适应架构）：
 * - 桌面宽屏（>=1024px）：中轴大球双翼舞台（max-w-[1180px]），左翼读数 / 中轴大球底缘沉入居中地区条 / 右翼右对齐实时流速与到期
 * - 平板与半屏（640–1023px）：左侧垂直读数配重 + 右侧贴底大球刻意右缘微遮渐隐，2D 模式自动垂直居中收拢
 * - 手机与极窄屏（<640px，含 390px 与 320px）：上方全宽流式双排读数 + 下方水平严格居中球体（或随 2D 自动切换紧凑横幅零留白）
 * - 关闭地图或手机隐藏地图时自动收敛为平衡网格；到期明细弹窗层级永远高于地图与地区筛选条
 */
export function HomeDashboard({
  ov,
  query,
  hasActiveFilters,
  hoveredRegion,
  onHoverRegion,
  onToggleRegion,
  onApplySort
}: {
  ov: OverviewValue;
  query: HomeQueryValue;
  hasActiveFilters: boolean;
  hoveredRegion: string | null;
  onHoverRegion: (code: string | null) => void;
  onToggleRegion: (code: string) => void;
  onApplySort: (by: SortKey, explicitDir?: "asc" | "desc") => void;
}) {
  const ds = getSdk();
  const fm = ds.format;
  const cfg = useConfig();
  const conn = useStore(ds.connection);
  const features = useStore(ds.features);
  const assetRes = useResource(ds.assetPreview);
  const assetDisplay = useStore(ds.preferences.assetDisplay);

  const isDesktop = useMediaMatch("(min-width: 1024px)", true);
  const isTabletUp = useMediaMatch("(min-width: 640px)", true);
  const isUltraNarrow = useMediaMatch("(max-width: 379.98px)", false);

  const [mapView, setMapView] = useState<"2d" | "3d">(cfg.home.regionMap.view);
  useEffect(() => {
    setMapView(cfg.home.regionMap.view);
  }, [cfg.home.regionMap.view]);

  const [expiryOpen, setExpiryOpen] = useState(false);
  const [nowSec, setNowSec] = useState(() => Date.now() / 1000);
  const expiryBoxRef = useRef<HTMLDivElement>(null);

  const assetAnimated = Boolean(cfg.home.assetPreview.animation && assetRes.data?.ratePerSecond);
  useEffect(() => {
    if (!assetAnimated) return;
    const id = window.setInterval(() => setNowSec(Date.now() / 1000), 1000);
    return () => window.clearInterval(id);
  }, [assetAnimated]);

  useEffect(() => {
    if (!expiryOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (expiryBoxRef.current && !expiryBoxRef.current.contains(e.target as Node)) {
        setExpiryOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpiryOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [expiryOpen]);

  const showNodes = cfg.home.nodesEnabled;
  const assetAllowed = Boolean(
    cfg.home.assetPreview.visible &&
      features["asset-preview"]?.availability === "ok" &&
      assetRes.availability === "ok"
  );
  const showAssetSlot = Boolean(
    assetAllowed &&
      (assetRes.data
        ? assetRes.data.coverage !== "empty"
        : assetRes.phase === "loading" && ov.total > 0)
  );
  const mapVisible = Boolean(
    ov.regions.length > 0 &&
      cfg.home.regionMap.enabled &&
      features["region-map"]?.availability === "ok"
  );
  const showMapStage = mapVisible && (isTabletUp || !cfg.home.regionMap.hideMobile);
  const regionsVisible = Boolean(cfg.home.region.enabled && ov.regions.length > 0);
  const showMapOrRegions = mapVisible || regionsVisible;

  if (!showNodes && !showAssetSlot && !showMapOrRegions) return null;

  const assetData =
    showAssetSlot && assetRes.data && assetRes.data.coverage !== "empty" ? assetRes.data : null;
  const assetDigits = cfg.home.assetPreview.digits ?? 2;
  const assetElapsed =
    assetData && assetAnimated && assetData.calculatedAt !== null
      ? Math.max(0, Math.min(3600, nowSec - assetData.calculatedAt))
      : 0;
  const assetDelta =
    assetData && assetElapsed > 0 && assetData.ratePerSecond
      ? assetElapsed * assetData.ratePerSecond
      : 0;
  const isRemaining = assetDisplay === "remaining";
  const assetAmount = assetData
    ? isRemaining
      ? assetData.remaining !== null
        ? Math.max(0, assetData.remaining - assetDelta)
        : null
      : assetData.created !== null
        ? assetData.created + assetDelta
        : null
    : null;

  const periodRatio =
    ov.periodTraffic.used !== null &&
    ov.periodTraffic.limit !== null &&
    ov.periodTraffic.limit > 0
      ? Math.min(100, (ov.periodTraffic.used / ov.periodTraffic.limit) * 100)
      : null;

  const expiredCount = ov.expiryCounts.expired;
  const within7dCount = ov.expiryCounts.within7d;
  const within30dCount = ov.expiryCounts.within30d;
  const hasExpiryAlert = expiredCount > 0 || within7dCount > 0 || within30dCount > 0;
  const nextExpiry = ov.expiringSoon[0] ?? null;

  const selectedRegions = query.regions ?? [];
  const isLive =
    ov.online > 0 &&
    conn.state !== "offline" &&
    conn.state !== "reconnecting" &&
    !conn.paused;

  const renderNodesTile = (size: "hero" | "xl" | "compact" | "xs") =>
    showNodes ? (
      <div className="min-w-0">
        <div className={TILE_LABEL}>
          {query.status === "online" ? "在线节点 · 仅看在线" : "在线节点"}
        </div>
        <button
          type="button"
          aria-pressed={query.status === "online"}
          onClick={() => ds.homeQuery.set({ status: query.status === "online" ? "all" : "online" })}
          title="点击切换仅看在线节点"
          className="mt-1 block cursor-pointer text-left"
        >
          <HeroNumber
            size={size}
            value={{
              num: String(ov.online),
              unit: `/ ${ov.total}`,
              fullText: `${ov.online} / ${ov.total} 在线`
            }}
          />
        </button>
        <div className={TILE_SUB}>
          {ov.offline > 0 ? (
            <button
              type="button"
              aria-pressed={query.status === "offline"}
              onClick={() =>
                ds.homeQuery.set({
                  status: query.status === "offline" ? "all" : "offline"
                })
              }
              className={`-mx-1.5 shrink-0 rounded px-1.5 font-medium text-rose-600 dark:text-rose-400 cursor-pointer ${
                query.status === "offline" ? "bg-rose-500/15" : "hover:bg-rose-500/10"
              }`}
            >
              {ov.offline} 离线
            </button>
          ) : (
            <span className="text-zinc-400 dark:text-zinc-500">
              {ov.total === 0 ? "暂无节点" : "全部在线"}
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => ds.homeQuery.reset()}
              className="shrink-0 whitespace-nowrap text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
            >
              清除筛选
            </button>
          )}
        </div>
      </div>
    ) : null;

  const trafficTile = showNodes ? (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span className="truncate">
          {ov.periodTraffic.nodeCount > 0
            ? `配额流量 (${ov.periodTraffic.nodeCount} 台)`
            : "全站累计流量"}
        </span>
        {ov.periodTraffic.highUsageCount > 0 && (
          <button
            type="button"
            onClick={() => onApplySort(ov.periodTraffic.suggestedSort, "asc")}
            className="shrink-0 text-[10px] font-medium text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
          >
            {ov.periodTraffic.highUsageCount} 台超 80%
          </button>
        )}
      </div>
      {ov.periodTraffic.nodeCount > 0 ? (
        <>
          <div className="mt-0.5 flex items-baseline gap-1 truncate text-[13px] tabular-nums">
            <strong className="font-semibold text-zinc-950 dark:text-zinc-50">
              <NumCell value={fm.bytes(ov.periodTraffic.used)} align="left" />
            </strong>
            {ov.periodTraffic.limit !== null && (
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                / {fm.bytes(ov.periodTraffic.limit).text}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
            {periodRatio !== null && (
              <span className="w-12 sm:w-16 shrink-0">
                <MetricBar
                  percent={periodRatio}
                  severity={
                    periodRatio >= 90 ? "critical" : periodRatio >= 80 ? "warn" : "ok"
                  }
                  heightClass="h-1"
                  tone="monochrome"
                />
              </span>
            )}
            <span className="truncate">今日 {fm.bytes(ov.todayTraffic.used).text}</span>
          </div>
        </>
      ) : (
        <>
          <div className="mt-0.5 truncate text-[13px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
            ↓ {fm.bytes(ov.traffic.in).text} · ↑ {fm.bytes(ov.traffic.out).text}
          </div>
          <div className="mt-0.5 truncate text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
            今日全站 {fm.bytes(ov.todayTraffic.used).text}
          </div>
        </>
      )}
    </div>
  ) : null;

  const assetTile = showAssetSlot ? (
    <div className="min-w-0">
      <button
        type="button"
        disabled={!assetData}
        onClick={() =>
          assetData && ds.preferences.assetDisplay.set(isRemaining ? "created" : "remaining")
        }
        title="点击切换「剩余价值 / 已创造价值」"
        className="group flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer disabled:cursor-default"
      >
        <span className="truncate">{isRemaining ? "当前剩余价值" : "累计已创造价值"}</span>
        <span className="shrink-0 rounded border border-zinc-200 dark:border-zinc-800 px-1 py-0 text-[9px] text-zinc-400 group-hover:border-zinc-400 dark:group-hover:border-zinc-600">
          切换
        </span>
      </button>
      <div className="mt-0.5 truncate text-[13px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
        {assetData ? (
          <NumCell value={fm.money(assetAmount, assetData.currency, assetDigits)} align="left" />
        ) : (
          <span className="text-zinc-400 dark:text-zinc-600">—</span>
        )}
      </div>
      <div className="mt-0.5 truncate text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
        {assetData && assetData.monthlyCost30d !== null
          ? `月均 ${fm.money(assetData.monthlyCost30d, assetData.currency, assetDigits).text}`
          : "月均 —"}
        {assetData && assetData.coverage !== "complete" && (
          <span className="ml-1.5 text-amber-600 dark:text-amber-400">
            · {fm.state("assetCoverage", assetData.coverage).text}
          </span>
        )}
      </div>
    </div>
  ) : null;

  const renderExpiryTile = (align: "left" | "right", popoverAnchor: "left" | "right" = align) => {
    if (!showNodes) return null;
    const isRight = align === "right";
    return (
      <div ref={expiryBoxRef} className={`relative z-40 min-w-0 ${isRight ? "w-full" : ""}`}>
        <button
          type="button"
          aria-expanded={expiryOpen}
          onClick={() => hasExpiryAlert && setExpiryOpen((v) => !v)}
          className={`group w-full ${isRight ? "text-right" : "text-left"} ${
            hasExpiryAlert ? "cursor-pointer" : "cursor-default"
          }`}
        >
          <div
            className={`flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 ${
              isRight ? "justify-end" : "justify-start"
            }`}
          >
            <span>到期提醒</span>
            {hasExpiryAlert && (
              <svg
                viewBox="0 0 12 12"
                width="11"
                height="11"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`opacity-65 transition-transform group-hover:opacity-100 ${
                  expiryOpen ? "rotate-180" : ""
                }`}
              >
                <path d="M3 4.5 6 7.5 9 4.5" />
              </svg>
            )}
          </div>
          <div
            className={`mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[13px] font-semibold tabular-nums ${
              isRight ? "justify-end" : "justify-start"
            }`}
          >
            {expiredCount > 0 && (
              <span className="text-rose-600 dark:text-rose-400">{expiredCount} 已过期</span>
            )}
            {within7dCount > 0 && (
              <span className="text-amber-600 dark:text-amber-400">{within7dCount} 台 7 天内</span>
            )}
            {expiredCount === 0 && within7dCount === 0 && within30dCount > 0 && (
              <span className="text-zinc-900 dark:text-zinc-100">{within30dCount} 台 30 天内</span>
            )}
            {!hasExpiryAlert && (
              <span className="font-normal text-zinc-400 dark:text-zinc-600">暂无临期</span>
            )}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-zinc-400 dark:text-zinc-500">
            {nextExpiry
              ? `最近：${nextExpiry.name}（${
                  nextExpiry.daysLeft === 0 ? "今日到期" : `${nextExpiry.daysLeft} 天后`
                }）`
              : expiredCount > 0
                ? "点击筛选已过期节点"
                : "未来 30 天无到期节点"}
          </div>
        </button>

        {expiryOpen && hasExpiryAlert && (
          <div
            className={`ds-popover absolute top-full z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-xl border p-3 text-left shadow-2xl shadow-black/15 dark:shadow-black/60 ${
              popoverAnchor === "right" ? "right-0" : "left-0"
            }`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-zinc-800 dark:text-zinc-200">
              <span>近期到期节点</span>
              {within7dCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExpiryOpen(false);
                    ds.homeQuery.set({ expiry: "within7d" });
                    onApplySort("expiry", "asc");
                  }}
                  className="text-[11px] text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
                >
                  筛选 7 天内 →
                </button>
              )}
            </div>
            <div className="mt-2 space-y-1 text-xs">
              {ov.expiringSoon.slice(0, 6).map((item) => (
                <a
                  key={item.sid}
                  href={ds.router.href("node", { sid: item.sid })}
                  onClick={() => setExpiryOpen(false)}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <span className="truncate text-zinc-700 dark:text-zinc-300">{item.name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    {item.daysLeft === 0 ? "今日到期" : `${item.daysLeft} 天`}
                  </span>
                </a>
              ))}
              {expiredCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExpiryOpen(false);
                    ds.homeQuery.set({ expiry: "expired" });
                    onApplySort("expiry", "asc");
                  }}
                  className="mt-1 w-full rounded-md bg-rose-500/10 px-2 py-1 text-left text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                >
                  另有 {expiredCount} 台已过期，点击查看
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // 关闭地图或移动端隐藏地图：回退全宽多列网格，不留右侧空白洞
  if (!showMapStage) {
    const heroColCount = showNodes ? 3 : 0;
    const opColCount = (showNodes ? 2 : 0) + (showAssetSlot ? 1 : 0);
    const colCount = Math.max(heroColCount, opColCount);
    const gridCols =
      colCount >= 3 ? "grid-cols-2 sm:grid-cols-3" : colCount === 2 ? "grid-cols-2" : "grid-cols-1";

    return (
      <section
        aria-label="集群实时概况"
        className="ds-hero-canvas relative z-10 pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80"
      >
        {colCount > 0 && (
          <div className="space-y-4">
            {heroColCount > 0 && (
              <div className={`grid ${gridCols} gap-x-6 gap-y-4`}>
                {showNodes && <div className="col-span-2 sm:col-span-1 min-w-0">{renderNodesTile("hero")}</div>}
                {showNodes && <SpeedTiles speed={ov.speed} live={isLive} />}
              </div>
            )}
            {opColCount > 0 && (
              <div
                className={`grid ${gridCols} gap-x-6 gap-y-3 ${
                  heroColCount > 0
                    ? "border-t border-zinc-200/75 dark:border-zinc-800/75 pt-3.5"
                    : ""
                }`}
              >
                {trafficTile}
                {assetTile}
                {renderExpiryTile("left")}
              </div>
            )}
          </div>
        )}
        {regionsVisible && (
          <div className={`relative z-20 ${colCount > 0 ? "mt-3.5" : ""}`}>
            <RegionFilterStrip
              regions={ov.regions}
              selectedRegions={selectedRegions}
              hoveredRegion={hoveredRegion}
              onHoverRegion={onHoverRegion}
              onToggleRegion={onToggleRegion}
            />
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="集群实时概况"
      className="ds-hero-canvas relative z-10 pb-4 border-b border-zinc-200/80 dark:border-zinc-800/80 overflow-x-clip"
    >
      {isDesktop ? (
        /* 桌面宽屏（>=1024px）：方案 C 中轴大球双翼 */
        <div className="mx-auto max-w-[1180px]">
          <div
            className={`grid items-center gap-0 ${
              mapView === "3d"
                ? "min-h-[270px] grid-cols-[minmax(204px,240px)_minmax(340px,1fr)_minmax(204px,240px)]"
                : "min-h-[228px] grid-cols-[minmax(204px,232px)_minmax(340px,1fr)_minmax(204px,232px)]"
            }`}
          >
            <div className="relative z-40 flex min-w-0 flex-col gap-4.5">
              {renderNodesTile("xl")}
              {trafficTile}
              {assetTile}
            </div>

            <div className={`relative z-5 min-w-0 ${mapView === "3d" ? "h-[270px]" : "h-[224px]"}`}>
              <WorldMapPanel
                variant="meridian"
                viewMode={mapView}
                onViewModeChange={setMapView}
                fadeBottom={regionsVisible}
                regions={ov.regions}
                selectedRegions={selectedRegions}
                hoveredRegion={hoveredRegion}
                onHoverRegion={onHoverRegion}
                onToggleRegion={onToggleRegion}
                showRegionPills={false}
                suppressIdleLabels={false}
              />
            </div>

            <div className="relative z-40 flex min-w-0 flex-col items-end gap-4.5 text-right">
              {showNodes && <SpeedTiles speed={ov.speed} live={isLive} align="right" xl />}
              {renderExpiryTile("right")}
            </div>
          </div>

          {regionsVisible && (
            <div className="relative z-20 mt-2.5 flex justify-center">
              <RegionFilterStrip
                regions={ov.regions}
                selectedRegions={selectedRegions}
                hoveredRegion={hoveredRegion}
                onHoverRegion={onHoverRegion}
                onToggleRegion={onToggleRegion}
                centered
              />
            </div>
          )}
        </div>
      ) : isTabletUp ? (
        /* 平板与半屏窗口（640–1023px）：左侧垂直读数配重 + 右侧贴底大球微渐隐，2D 模式自动垂直居中收敛 */
        <div>
          <div
            className={
              mapView === "3d"
                ? "relative min-h-[268px]"
                : "relative flex min-h-[220px] items-center gap-5"
            }
          >
            <div className="relative z-40 flex w-[232px] shrink-0 flex-col gap-3">
              {renderNodesTile("hero")}
              {showNodes && <SpeedTiles speed={ov.speed} live={isLive} compact />}
              {trafficTile}
              {assetTile}
              {renderExpiryTile("left")}
            </div>

            <div
              className={
                mapView === "3d"
                  ? `pointer-events-auto absolute left-[204px] -right-4 sm:-right-6 -top-1 z-5 ${
                      regionsVisible ? "bottom-[-68px]" : "bottom-0"
                    }`
                  : "pointer-events-auto relative z-5 h-[196px] flex-1 min-w-0"
              }
            >
              <WorldMapPanel
                variant="tablet-split"
                viewMode={mapView}
                onViewModeChange={setMapView}
                fadeBottom={regionsVisible}
                regions={ov.regions}
                selectedRegions={selectedRegions}
                hoveredRegion={hoveredRegion}
                onHoverRegion={onHoverRegion}
                onToggleRegion={onToggleRegion}
                showRegionPills={false}
                suppressIdleLabels={false}
              />
            </div>
          </div>

          {regionsVisible && (
            <div className="relative z-20 mt-3 flex justify-center">
              <RegionFilterStrip
                regions={ov.regions}
                selectedRegions={selectedRegions}
                hoveredRegion={hoveredRegion}
                onHoverRegion={onHoverRegion}
                onToggleRegion={onToggleRegion}
                centered
              />
            </div>
          )}
        </div>
      ) : (
        /* 手机与极窄屏（<640px，平滑覆盖 390px 与 320px）：上方全宽流式双排读数 + 下方水平严格居中球体（或 2D 自适应横幅） */
        <div>
          {(showNodes || showAssetSlot) && (
            <div className="relative z-40">
              {showNodes && (
                <div
                  className={`grid grid-cols-3 ${isUltraNarrow ? "gap-x-2 gap-y-2" : "gap-x-3 gap-y-2"}`}
                >
                  {renderNodesTile(isUltraNarrow ? "xs" : "compact")}
                  <div className="col-span-2">
                    <SpeedTiles
                      speed={ov.speed}
                      live={isLive}
                      compact
                      compactSize={isUltraNarrow ? "xs" : "compact"}
                    />
                  </div>
                </div>
              )}

              {(showNodes || showAssetSlot) && (
                <div
                  className={`grid grid-cols-2 ${
                    isUltraNarrow ? "gap-x-2.5 gap-y-2" : "gap-x-3.5 gap-y-2.5"
                  } ${showNodes ? "mt-2.5 border-t border-zinc-200/75 dark:border-zinc-800/75 pt-2.5" : ""}`}
                >
                  {trafficTile}
                  {assetTile}
                  {showNodes && (
                    <div className={showAssetSlot ? "col-span-2" : ""}>
                      {renderExpiryTile("left", showAssetSlot ? "left" : "right")}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            className={`relative z-5 ${
              mapView === "3d"
                ? `mt-2 ${isUltraNarrow ? "h-[158px]" : "h-[192px]"}`
                : "mt-2 aspect-[2.55/1] min-h-[112px] max-h-[164px] w-full"
            }`}
          >
            <WorldMapPanel
              variant="mobile-center"
              viewMode={mapView}
              onViewModeChange={setMapView}
              fadeBottom={regionsVisible}
              regions={ov.regions}
              selectedRegions={selectedRegions}
              hoveredRegion={hoveredRegion}
              onHoverRegion={onHoverRegion}
              onToggleRegion={onToggleRegion}
              showRegionPills={false}
              suppressIdleLabels={false}
            />
          </div>

          {regionsVisible && (
            <div className="relative z-20 mt-2.5 flex justify-center">
              <RegionFilterStrip
                regions={ov.regions}
                selectedRegions={selectedRegions}
                hoveredRegion={hoveredRegion}
                onHoverRegion={onHoverRegion}
                onToggleRegion={onToggleRegion}
                centered
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
