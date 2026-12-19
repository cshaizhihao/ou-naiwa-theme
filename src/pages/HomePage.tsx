import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  ExpiryFilter,
  NodeView,
  SortKey,
} from "../dstatus-theme";
import {
  getSdk,
  MetricBar,
  NumCell,
  RegionIcon,
  ResourceBanner,
  severityTone,
  useConfig,
  useResource,
  useStore,
  useThemeSettings,
} from "../sdk";
import { PulseOverview, PulseCard, Near } from "../components/Pulse";
import { NaiwaAccents } from "../components/NaiwaAccents";
import { captureNodeOrigin, nodeTravelClass, takeHomeReturn } from "../nodeMotion";
import { VisitorBoard } from "../components/VisitorBoard";

const EXPIRY_OPTIONS: Array<{ id: ExpiryFilter; label: string }> = [
  { id: "all", label: "全部到期" },
  { id: "expired", label: "已过期" },
  { id: "within3d", label: "3 天内" },
  { id: "within7d", label: "7 天内" },
  { id: "within30d", label: "30 天内" },
];

const HEALTH_FILTERS: Array<{
  id: NodeView["health"]["level"];
  label: string;
}> = [
  { id: "ok", label: "正常" },
  { id: "warn", label: "警告" },
  { id: "critical", label: "严重" },
  { id: "offline", label: "离线" },
];

export function HomePage() {
  const ds = getSdk();
  const fm = ds.format;
  const cfg = useConfig();
  const settings = useThemeSettings();
  const overviewRes = useResource(ds.overview);
  const netRes = useResource(ds.network);
  const query = useStore(ds.homeQuery);
  const resultsRes = useResource(ds.homeQuery.results);
  const [homeView, changeView] = useState(() =>
    ds.storage.get<string>("view", "card") === "list" ? "list" : "card",
  );
  const setView = (v: string) => {
    changeView(v);
    ds.storage.set("view", v);
  };
  const [homeNetwork, selectNetwork] = useState(() =>
    ds.storage.get<string>("network", "isp") === "aggregate"
      ? "aggregate"
      : "isp",
  );
  const setNetwork = (v: string) => {
    selectNetwork(v);
    ds.storage.set("network", v);
  };
  const homeSort = useStore(ds.preferences.homeSort);
  const realtimeSort = useStore(ds.preferences.homeRealtimeSort);
  const groupSelMode = useStore(ds.preferences.homeGroupSelection);
  const pinnedList = useStore(ds.preferences.pinned);

  // 实时采样可让出主线程，筛选、顺序、权限和首屏变化必须立即显示。
  const sample = useMemo(
    () => ({
      list: resultsRes.data?.list,
      network: netRes.data,
      query,
      homeNetwork,
      cfg,
    }),
    [resultsRes.data?.list, netRes.data, query, homeNetwork, cfg],
  );
  const deferred =
    useDeferredValue(homeView === "list" ? null : sample) ?? sample;
  const previous = deferred.list;
  const previousCards =
    deferred !== sample &&
    deferred.query === query &&
    deferred.homeNetwork === homeNetwork &&
    deferred.cfg === cfg
      ? previous
      : null;

  const homeReturn = useRef<ReturnType<typeof takeHomeReturn>>(undefined);
  const returnHandled = useRef(false);
  const returnHighlight = useRef<{ element: HTMLElement; timer: number } | undefined>(undefined);
  const priorOnline = useRef(new Map<string, boolean>());
  const [recoveries, setRecoveries] = useState<Record<string, number>>({});
  useLayoutEffect(() => {
    if (returnHandled.current) return;
    homeReturn.current ??= takeHomeReturn();
    const target = homeReturn.current;
    if (!target || !sample.list?.length) return;
    const frame = requestAnimationFrame(() => {
      const elements = document.querySelectorAll<HTMLElement>("[data-node-sid]");
      const card = Array.from(elements).find((element) => element.dataset.nodeSid === target.sid);
      if (target.restore) {
        const anchor = card?.closest<HTMLElement>(".pulse-cell") ?? card;
        const top = anchor ? window.scrollY + anchor.getBoundingClientRect().top - target.offset : target.scrollY;
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
      }
      if (card) {
        card.setAttribute("data-return-highlight", "true");
        returnHighlight.current = {
          element: card,
          timer: window.setTimeout(() => {
            card.removeAttribute("data-return-highlight");
            returnHighlight.current = undefined;
          }, 1650),
        };
      }
      returnHandled.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [sample.list]);
  useEffect(() => () => {
    if (!returnHighlight.current) return;
    window.clearTimeout(returnHighlight.current.timer);
    returnHighlight.current.element.removeAttribute("data-return-highlight");
  }, []);
  useEffect(() => {
    if (!sample.list) return;
    const recovered = sample.list.filter((node) =>
      node.online && priorOnline.current.get(node.sid) === false);
    for (const node of sample.list) priorOnline.current.set(node.sid, node.online);
    if (!recovered.length) return;
    const now = Date.now();
    setRecoveries((previous) => {
      const fresh = Object.fromEntries(Object.entries(previous).filter(([, at]) => now - at < 1800));
      for (const node of recovered) fresh[node.sid] = now;
      return fresh;
    });
  }, [sample.list]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const pinnedSet = useMemo(() => new Set(pinnedList), [pinnedList]);

  const handleTogglePin = useCallback(
    (sid: string) => {
      ds.preferences.pinned.toggle(sid);
    },
    [ds],
  );

  const toggleTag = useCallback(
    (name: string) => {
      const cur = ds.homeQuery.get().tags ?? [];
      const next = cur.includes(name)
        ? cur.filter((t) => t !== name)
        : [...cur, name];
      ds.homeQuery.set({ tags: next });
    },
    [ds],
  );

  // 键盘 `/` 快捷键直达搜索框（不劫持输入框内输入）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        !(
          e.key === "/" ||
          ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")
        ) ||
        e.altKey
      )
        return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (resultsRes.availability !== "ok") {
    return (
      <ResourceBanner
        title={
          fm.availability(resultsRes.availability, resultsRes.error?.code).text
        }
        detail="当前站点配置暂未开放此节点列表。"
      />
    );
  }
  if (resultsRes.error && !resultsRes.data) {
    return (
      <ResourceBanner
        title="节点数据加载失败"
        detail={fm.error(resultsRes.error).text}
        onRetry={() => resultsRes.refresh()}
      />
    );
  }

  const ov = overviewRes.data;
  const qData = resultsRes.data;
  const isInitialLoading = resultsRes.phase === "loading" && !qData;
  const nodes = qData?.list ?? [];
  const netMap = netRes.data ?? {};
  const selectedGroups = query.groups ?? [];
  const selectedRegions = query.regions ?? [];
  const selectedTags = query.tags ?? [];
  const selectedHealth = query.health ?? [];

  const hasActiveFilters = Boolean(
    query.search ||
    selectedGroups.length ||
    selectedRegions.length ||
    selectedTags.length ||
    selectedHealth.length ||
    (query.status && query.status !== "all") ||
    (query.expiry && query.expiry !== "all"),
  );

  const toggleGroup = (id: string) => {
    if (groupSelMode === "single") {
      ds.homeQuery.set({ groups: selectedGroups.includes(id) ? [] : [id] });
    } else {
      const next = selectedGroups.includes(id)
        ? selectedGroups.filter((g) => g !== id)
        : [...selectedGroups, id];
      ds.homeQuery.set({ groups: next });
    }
  };

  const toggleRegion = (code: string) => {
    const next = selectedRegions.includes(code)
      ? selectedRegions.filter((r) => r !== code)
      : [...selectedRegions, code];
    ds.homeQuery.set({ regions: next });
  };

  const toggleHealth = (lvl: NodeView["health"]["level"]) => {
    const next = selectedHealth.includes(lvl)
      ? selectedHealth.filter((h) => h !== lvl)
      : [...selectedHealth, lvl];
    ds.homeQuery.set({ health: next });
  };

  const applySort = (by: SortKey, explicitDir?: "asc" | "desc") => {
    const opt = ds.nodes.sortOptions.find((o) => o.key === by);
    const dir =
      explicitDir ??
      (homeSort.by === by
        ? homeSort.dir === "asc"
          ? "desc"
          : "asc"
        : (opt?.defaultDirection ?? "desc"));
    ds.preferences.homeSort.set({ by, dir });
    ds.homeQuery.set({ sort: { by, dir } });
  };

  const compact = settings.density === "compact";
  const showCardCarrierLines = homeNetwork === "isp" &&
    cfg.home.networkHasTargets && (cfg.home.fields.latency || cfg.home.fields.packetLoss);
  // 仅统计可被「清空全部 / homeQuery.reset()」清除的真实筛选条件，避免排序偏好导致「筛选 N」与「清空全部」口径打架
  const advancedFilterCount =
    selectedHealth.length +
    selectedTags.length +
    (query.expiry && query.expiry !== "all" ? 1 : 0);

  const rowPy = compact ? "py-1.5" : "py-2.5";
  const headPy = compact ? "py-2" : "py-2.5";
  const showListNetwork =
    cfg.home.networkHasTargets &&
    (cfg.home.fields.latency || cfg.home.fields.packetLoss);
  const netSortKey: SortKey = cfg.home.fields.latency ? "latency" : "loss";
  const sortArrow = (key: SortKey) => (
    <span className="inline-block w-2.5 text-center" aria-hidden="true">
      {homeSort.by === key ? (homeSort.dir === "asc" ? "↑" : "↓") : ""}
    </span>
  );
  const ariaSortFor = (key: SortKey): "ascending" | "descending" | "none" =>
    homeSort.by === key
      ? homeSort.dir === "asc"
        ? "ascending"
        : "descending"
      : "none";

  const sortControl = (
    <div className="inline-flex h-8 items-center rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-transparent text-xs">
      <select
        aria-label="排序方式"
        value={homeSort.by}
        onChange={(e) => applySort(e.target.value as SortKey)}
        className="h-full bg-transparent pl-2 pr-1 text-xs text-zinc-700 dark:text-zinc-300 outline-none cursor-pointer"
      >
        {ds.nodes.sortOptions.map((opt) => (
          <option
            key={opt.key}
            value={opt.key}
            className="bg-white dark:bg-zinc-900"
          >
            {fm.sort(opt.key).text}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() =>
          applySort(homeSort.by, homeSort.dir === "asc" ? "desc" : "asc")
        }
        className="h-full border-l border-zinc-200/80 dark:border-zinc-800 px-2 text-[11px] text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
        title={
          homeSort.dir === "asc"
            ? "当前升序，点击切降序"
            : "当前降序，点击切升序"
        }
        aria-label="切换升序/降序"
      >
        {homeSort.dir === "asc" ? "↑" : "↓"}
      </button>
    </div>
  );
  return (
    <div className="pulse-home space-y-3" data-density={settings.density}>
      <NaiwaAccents />
      {settings.showWelcomeBoard && <VisitorBoard />}
      {ov && <PulseOverview ov={ov} />}

      {hasActiveFilters && (
        <button className="clear-pulse" onClick={() => ds.homeQuery.reset()}>
          已筛选 {nodes.length} 台 · 清除筛选 ×
        </button>
      )}
      {/* 极简无框单行目录控制栏（高级筛选按需展开，默认零噪声直出节点） */}
      <section aria-label="节点筛选与排序" className="pulse-tools space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* 左：节点标题 + 清爽分组切换 */}
          <div className="ds-no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
            <h2 className="mr-2 inline-flex shrink-0 items-baseline gap-1.5 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              <span>节点</span>
              <span className="text-xs font-normal tabular-nums text-zinc-400 dark:text-zinc-500">
                {isInitialLoading ? "—" : nodes.length}
                {hasActiveFilters && ov ? ` / ${ov.total}` : ""}
              </span>
            </h2>
            <button
              type="button"
              onClick={() => ds.homeQuery.set({ groups: [] })}
              className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedGroups.length === 0
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              }`}
            >
              全部
            </button>
            {(qData?.groups ?? [])
              .filter((g) => g.catalogCount > 0)
              .map((g) => {
                const active = selectedGroups.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGroup(g.id)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    {g.name}{" "}
                    <span className="opacity-60 tabular-nums">
                      {g.matchedCount}
                    </span>
                  </button>
                );
              })}
          </div>

          {/* 右：搜索（/快捷键）+ 排序 + 按需筛选 + 三网/视图切换 */}
          <div className="flex w-full sm:w-auto flex-wrap items-center gap-1.5">
            <div className="relative min-w-[8.5rem] flex-1 sm:flex-initial">
              <input
                ref={searchRef}
                type="search"
                value={query.search ?? ""}
                onChange={(e) => ds.homeQuery.set({ search: e.target.value })}
                placeholder="搜索节点…"
                className="h-8 w-full sm:w-44 lg:w-56 @[1500px]/main:w-64 rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-transparent px-2.5 sm:pr-7 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
              />
              {!query.search && (
                <kbd className="pointer-events-none hidden sm:inline-flex absolute right-2 top-1/2 -translate-y-1/2 h-4 min-w-4 items-center justify-center rounded border border-zinc-200 dark:border-zinc-800 px-1 font-mono text-[10px] text-zinc-400">
                  /
                </kbd>
              )}
            </div>

            <div className="hidden md:flex">{sortControl}</div>

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                filtersOpen || advancedFilterCount > 0
                  ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                  : "border-zinc-200/90 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              <svg
                viewBox="0 0 16 16"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.5 4h11M4.5 8h7M6.5 12h3" />
              </svg>
              <span>筛选</span>
              {advancedFilterCount > 0 && (
                <span className="tabular-nums opacity-85">
                  {advancedFilterCount}
                </span>
              )}
            </button>

            {cfg.home.networkHasTargets && (
              <div className="inline-flex h-8 items-center rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setNetwork("isp")}
                  className={`h-full rounded-md px-2 font-medium cursor-pointer transition-colors ${
                    homeNetwork === "isp"
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  三网
                </button>
                <button
                  type="button"
                  onClick={() => setNetwork("aggregate")}
                  className={`h-full rounded-md px-2 font-medium cursor-pointer transition-colors ${
                    homeNetwork === "aggregate"
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                      : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  综合
                </button>
              </div>
            )}

            <div className="inline-flex h-8 items-center rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-0.5">
              <button
                type="button"
                onClick={() => setView("card")}
                title="卡片视图"
                aria-label="卡片视图"
                className={`inline-flex h-full w-7 items-center justify-center rounded-md cursor-pointer transition-colors ${
                  homeView === "card"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <svg
                  viewBox="0 0 16 16"
                  width="13"
                  height="13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="5" height="5" rx="1" />
                  <rect x="9" y="2" width="5" height="5" rx="1" />
                  <rect x="2" y="9" width="5" height="5" rx="1" />
                  <rect x="9" y="9" width="5" height="5" rx="1" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                title="列表视图"
                aria-label="列表视图"
                className={`inline-flex h-full w-7 items-center justify-center rounded-md cursor-pointer transition-colors ${
                  homeView === "list"
                    ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                <svg
                  viewBox="0 0 16 16"
                  width="13"
                  height="13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* 按需展开的高级筛选面板（保留全部专业筛选能力：健康四态 / 到期 / 置顶 / 实时排序 / 多选分组 / 标签目录） */}
        {filtersOpen && (
          <div className="ds-surface rounded-xl border p-3 space-y-2.5">
            <div className="md:hidden">{sortControl}</div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {HEALTH_FILTERS.map((hf) => {
                  const cnt = qData?.counts.health[hf.id] ?? 0;
                  const active = selectedHealth.includes(hf.id);
                  return (
                    <button
                      key={hf.id}
                      type="button"
                      onClick={() => toggleHealth(hf.id)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? hf.id === "ok"
                            ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                            : severityTone(hf.id).badge
                          : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${severityTone(hf.id).dot}`}
                      />
                      <span>{hf.label}</span>
                      <span className="tabular-nums opacity-70">{cnt}</span>
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="按到期筛选"
                value={query.expiry ?? "all"}
                onChange={(e) =>
                  ds.homeQuery.set({ expiry: e.target.value as ExpiryFilter })
                }
                className="h-7 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 text-xs text-zinc-700 dark:text-zinc-300"
              >
                {EXPIRY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({qData?.counts.expiry[opt.id] ?? 0})
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-pressed={Boolean(query.pinnedFirst)}
                onClick={() =>
                  ds.homeQuery.set({ pinnedFirst: !query.pinnedFirst })
                }
                className={`h-7 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer ${
                  query.pinnedFirst
                    ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                }`}
              >
                ★ 置顶优先 ({qData?.counts.pinned ?? 0})
              </button>

              <button
                type="button"
                aria-pressed={realtimeSort}
                onClick={() => {
                  const next = !realtimeSort;
                  ds.preferences.homeRealtimeSort.set(next);
                  ds.homeQuery.set({ realtimeSort: next });
                }}
                className={`h-7 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer ${
                  realtimeSort
                    ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                }`}
                title="开启后按实时指标每 10 秒自动重排"
              >
                实时排序
              </button>

              {(qData?.groups.filter((g) => g.catalogCount > 0).length ?? 0) >
                1 && (
                <button
                  type="button"
                  onClick={() =>
                    ds.preferences.homeGroupSelection.set(
                      groupSelMode === "single" ? "multiple" : "single",
                    )
                  }
                  className="h-7 rounded-md border border-zinc-200 dark:border-zinc-800 px-2 text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {groupSelMode === "multiple" ? "多选分组" : "单选分组"}
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => ds.homeQuery.reset()}
                  className="ml-auto h-7 rounded-md px-2 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
                >
                  清空全部
                </button>
              )}
            </div>

            {cfg.home.region.enabled && (
              <div className="flex flex-wrap gap-2 text-xs">
                {qData?.regions.map((r) => (
                  <button
                    key={r.id}
                    aria-pressed={selectedRegions.includes(r.id)}
                    onClick={() => toggleRegion(r.id)}
                  >
                    {r.name} {r.matchedCount}
                  </button>
                ))}
              </div>
            )}
            {cfg.home.tagsVisible && (qData?.tags.length ?? 0) > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 dark:border-zinc-800/80 pt-2">
                <span className="shrink-0 text-[11px] text-zinc-400">标签</span>
                {qData!.tags.map((t) => {
                  const active = selectedTags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTag(t.id)}
                      className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950"
                          : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
                      }`}
                    >
                      {t.name}{" "}
                      <span className="opacity-65 tabular-nums">
                        {t.matchedCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 节点主体区：首次加载 / 空态 / 卡片网格 / 可排序列表 */}
      {isInitialLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="min-h-[420px] flex items-center justify-center text-xs text-zinc-500 dark:text-zinc-400 ds-delayed-loading"
        >
          正在加载节点数据…
        </div>
      ) : nodes.length === 0 ? (
        <ResourceBanner
          title={
            hasActiveFilters ? "没有符合当前筛选条件的节点" : "暂无可展示的节点"
          }
          detail={
            hasActiveFilters
              ? "可清除部分筛选条件后重试。"
              : "请稍候或联系站点管理员。"
          }
          actionLabel={hasActiveFilters ? "清空筛选" : "刷新数据"}
          onRetry={() =>
            hasActiveFilters ? ds.homeQuery.reset() : resultsRes.refresh()
          }
        />
      ) : homeView === "list" ? (
        <div
          className={`ds-surface overflow-x-auto rounded-xl ${
            cfg.home.listStyle === "split"
              ? "border-0 bg-transparent!"
              : "border"
          }`}
        >
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200/80 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400">
                <th
                  className={`${headPy} pl-4 pr-2 font-medium`}
                  aria-sort={ariaSortFor("name")}
                >
                  <button
                    type="button"
                    onClick={() => applySort("name")}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <span>节点</span>
                    {sortArrow("name")}
                  </button>
                </th>
                <th
                  className={`px-2 ${headPy} font-medium`}
                  aria-sort={ariaSortFor("cpu")}
                >
                  <button
                    type="button"
                    onClick={() => applySort("cpu")}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <span>CPU</span>
                    {sortArrow("cpu")}
                  </button>
                </th>
                <th
                  className={`px-2 ${headPy} font-medium`}
                  aria-sort={ariaSortFor("memory")}
                >
                  <button
                    type="button"
                    onClick={() => applySort("memory")}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <span>内存</span>
                    {sortArrow("memory")}
                  </button>
                </th>
                <th
                  className={`px-2 ${headPy} font-medium`}
                  aria-sort={ariaSortFor("disk")}
                >
                  <button
                    type="button"
                    onClick={() => applySort("disk")}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <span>硬盘</span>
                    {sortArrow("disk")}
                  </button>
                </th>
                <th
                  className={`px-2 ${headPy} font-medium`}
                  aria-sort={ariaSortFor("inSpeed")}
                >
                  <button
                    type="button"
                    onClick={() => applySort("inSpeed")}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <span>实时速率</span>
                    {sortArrow("inSpeed")}
                  </button>
                </th>
                <th
                  className={`px-2 ${headPy} font-medium`}
                  aria-sort={ariaSortFor("remainingTraffic")}
                >
                  <button
                    type="button"
                    onClick={() => applySort("remainingTraffic")}
                    className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <span>流量</span>
                    {sortArrow("remainingTraffic")}
                  </button>
                </th>
                {showListNetwork && (
                  <th
                    className={`px-2 ${headPy} font-medium`}
                    aria-sort={ariaSortFor(netSortKey)}
                  >
                    <button
                      type="button"
                      onClick={() => applySort(netSortKey)}
                      className="inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                    >
                      <span>网络</span>
                      {sortArrow(netSortKey)}
                    </button>
                  </th>
                )}
                <th
                  className={`${headPy} pl-2 pr-4 text-right font-medium`}
                  aria-sort={
                    cfg.home.fields.expireTime
                      ? ariaSortFor("expiry")
                      : undefined
                  }
                >
                  {cfg.home.fields.expireTime ? (
                    <button
                      type="button"
                      onClick={() => applySort("expiry")}
                      className="inline-flex items-center justify-end gap-0.5 whitespace-nowrap cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-100"
                    >
                      <span>到期 / 置顶</span>
                      {sortArrow("expiry")}
                    </button>
                  ) : (
                    <span>置顶</span>
                  )}
                </th>
              </tr>
            </thead>
            <tbody
              className={
                cfg.home.listStyle === "split"
                  ? "divide-y divide-transparent"
                  : "divide-y divide-zinc-100 dark:divide-zinc-800/80"
              }
            >
              {nodes.map((node) => {
                const net = netMap[node.sid];
                const tone = severityTone(node.health.level);
                const canDetail =
                  node.detailAvailability === "ok" &&
                  cfg.pages.includes("node");
                const fullest =
                  node.fullestDisk?.percent ?? node.disk?.usage ?? null;
                const fullestSeverity =
                  fullest === null
                    ? "unknown"
                    : fullest >= 90
                      ? "critical"
                      : fullest >= 80
                        ? "warn"
                        : "ok";
                const isPinned = pinnedSet.has(node.sid);
                return (
                  <tr
                    key={node.sid}
                    data-node-sid={node.sid}
                    className="home-node-row hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60 transition-colors"
                  >
                    <td className={`${rowPy} pl-4 pr-2`}>
                      <div className={`${nodeTravelClass(node.sid)} flex items-center gap-2`}>
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${tone.dot}`}
                        />
                        <RegionIcon
                          region={node.region}
                          size="sm"
                          title={fm.region(node.region, "short").text}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {canDetail ? (
                              <a
                                href={ds.router.href("node", { sid: node.sid })}
                                onClick={(event) => captureNodeOrigin(event, node.sid)}
                                className="font-medium text-zinc-950 dark:text-zinc-50 hover:underline truncate max-w-[12rem] lg:max-w-[18rem] @[1400px]/main:max-w-[26rem]"
                              >
                                {node.name}
                              </a>
                            ) : (
                              <span className="font-medium text-zinc-950 dark:text-zinc-50 truncate max-w-[12rem] lg:max-w-[18rem] @[1400px]/main:max-w-[26rem]">
                                {node.name}
                              </span>
                            )}
                            {node.protocol && (
                              <span className="rounded border border-zinc-200 dark:border-zinc-700 px-1 text-[9px] font-mono text-zinc-500">
                                {fm.protocol(node.protocol).text}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate max-w-[14rem] lg:max-w-[20rem] @[1400px]/main:max-w-[28rem]">
                            {fm.region(node.region, "short").text}
                            {node.groups.length > 0
                              ? ` · ${node.groups.map((g) => g.name).join("/")}`
                              : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={`px-2 ${rowPy}`}>
                      <div className="inline-flex items-center gap-2">
                        <NumCell
                          value={fm.percent(node.cpu.usage)}
                          className={
                            node.online &&
                            (node.cpu.severity === "critical" ||
                              node.cpu.severity === "warn")
                              ? severityTone(node.cpu.severity).text
                              : "text-zinc-900 dark:text-zinc-100"
                          }
                        />
                        <div className="hidden @[1280px]/main:block w-11">
                          <MetricBar
                            percent={node.cpu.usage}
                            severity={
                              node.online ? node.cpu.severity : "offline"
                            }
                            heightClass="h-1"
                            tone="monochrome"
                          />
                        </div>
                      </div>
                    </td>
                    <td className={`px-2 ${rowPy}`}>
                      <div className="inline-flex items-center gap-2">
                        <NumCell
                          value={fm.percent(node.memory?.usage)}
                          className={
                            node.online &&
                            node.memory &&
                            (node.memory.severity === "critical" ||
                              node.memory.severity === "warn")
                              ? severityTone(node.memory.severity).text
                              : "text-zinc-900 dark:text-zinc-100"
                          }
                        />
                        <div className="hidden @[1280px]/main:block w-11">
                          <MetricBar
                            percent={node.memory?.usage ?? null}
                            severity={
                              node.online
                                ? (node.memory?.severity ?? "unknown")
                                : "offline"
                            }
                            heightClass="h-1"
                            tone="monochrome"
                          />
                        </div>
                      </div>
                    </td>
                    <td className={`px-2 ${rowPy}`}>
                      <div className="inline-flex items-center gap-2">
                        <NumCell
                          value={fm.percent(fullest)}
                          className={
                            node.online &&
                            (fullestSeverity === "critical" ||
                              fullestSeverity === "warn")
                              ? severityTone(fullestSeverity).text
                              : "text-zinc-900 dark:text-zinc-100"
                          }
                        />
                        <div className="hidden @[1280px]/main:block w-11">
                          <MetricBar
                            percent={fullest}
                            severity={node.online ? fullestSeverity : "offline"}
                            heightClass="h-1"
                            tone="monochrome"
                          />
                        </div>
                      </div>
                    </td>
                    <td className={`px-2 ${rowPy} font-mono text-[11px]`}>
                      <div>
                        ↓ <NumCell value={fm.speed(node.net.inSpeed)} />
                      </div>
                      <div className="text-zinc-400">
                        ↑ <NumCell value={fm.speed(node.net.outSpeed)} />
                      </div>
                    </td>
                    <td
                      className={`px-2 ${rowPy} font-mono text-[11px] whitespace-nowrap`}
                    >
                      {node.traffic.readState === "ok" ? (
                        <>
                          <span>
                            {
                              fm.bytes(node.traffic.used, node.traffic.unitBase)
                                .text
                            }
                          </span>
                          {!node.traffic.unlimited &&
                          node.traffic.limit !== null ? (
                            <span className="text-zinc-400 dark:text-zinc-500">
                              {" / "}
                              {
                                fm.bytes(
                                  node.traffic.limit,
                                  node.traffic.unitBase,
                                ).text
                              }
                            </span>
                          ) : (
                            <span className="text-zinc-400 dark:text-zinc-500">
                              {" "}
                              · 不限
                            </span>
                          )}
                          {node.traffic.overLimit &&
                            node.traffic.usedToLimitRatio !== null && (
                              <span className="ml-1 font-semibold text-rose-600 dark:text-rose-400">
                                ({fm.ratio(node.traffic.usedToLimitRatio).text})
                              </span>
                            )}
                        </>
                      ) : (
                        <span className="text-zinc-400 dark:text-zinc-500">
                          {node.traffic.readState === "loading" ||
                          node.traffic.readState === "pending"
                            ? fm.trafficState(node.traffic).text
                            : "--"}
                        </span>
                      )}
                    </td>
                    {showListNetwork && (
                      <td
                        className={`px-2 ${rowPy} font-mono text-[11px] whitespace-nowrap`}
                      >
                        {net ? (
                          net.unresponsive ? (
                            <span className="text-rose-600 dark:text-rose-400 font-medium">
                              无响应
                            </span>
                          ) : homeNetwork === "isp" && net.isps.length > 0 ? (
                            <>
                              <span className="hidden @[1280px]/main:inline-flex items-baseline gap-2.5">
                                {net.isps.map((isp) => {
                                  const notConfigured =
                                    isp.targetCount === 0 &&
                                    isp.state !== "loading" &&
                                    isp.state !== "refresh-failed";
                                  const isUnresp =
                                    !notConfigured && isp.unresponsive === true;
                                  const latWarn =
                                    !notConfigured &&
                                    !isUnresp &&
                                    (isp.latencySeverity === "warn" ||
                                      isp.latencySeverity === "critical");
                                  return (
                                    <span
                                      key={isp.code}
                                      className="inline-flex items-baseline gap-1"
                                    >
                                      <span className="font-sans text-[10px] text-zinc-400 dark:text-zinc-500">
                                        {isp.isp}
                                      </span>
                                      <span
                                        className={
                                          isUnresp
                                            ? "text-rose-600 dark:text-rose-400 font-medium"
                                            : latWarn
                                              ? severityTone(
                                                  isp.latencySeverity,
                                                ).text
                                              : notConfigured
                                                ? "text-zinc-400 dark:text-zinc-500"
                                                : "text-zinc-900 dark:text-zinc-100"
                                        }
                                      >
                                        {notConfigured
                                          ? "未配置"
                                          : isUnresp
                                            ? "无响应"
                                            : cfg.home.fields.latency
                                              ? fm.latency(isp.latencyMs).text
                                              : fm.loss(isp.lossPct).text}
                                      </span>
                                      {cfg.home.fields.latency &&
                                        cfg.home.fields.packetLoss &&
                                        !notConfigured &&
                                        !isUnresp &&
                                        (isp.lossPct ?? 0) >= 1 && (
                                          <span
                                            className={`text-[10px] ${
                                              (isp.lossPct ?? 0) >= 3
                                                ? "text-rose-600 dark:text-rose-400"
                                                : "text-amber-600 dark:text-amber-400"
                                            }`}
                                          >
                                            {fm.loss(isp.lossPct).text}
                                          </span>
                                        )}
                                    </span>
                                  );
                                })}
                              </span>
                              <span className="inline-flex @[1280px]/main:hidden items-baseline gap-1.5">
                                {cfg.home.fields.latency && (
                                  <span
                                    className={
                                      net.latencySeverity === "warn" ||
                                      net.latencySeverity === "critical"
                                        ? severityTone(net.latencySeverity).text
                                        : "text-zinc-900 dark:text-zinc-100"
                                    }
                                  >
                                    <NumCell
                                      value={fm.latency(net.latencyMs)}
                                    />
                                  </span>
                                )}
                                {cfg.home.fields.packetLoss && (
                                  <span
                                    className={
                                      (net.lossPct ?? 0) >= 3 ||
                                      net.lossSeverity === "critical"
                                        ? "text-rose-600 dark:text-rose-400"
                                        : (net.lossPct ?? 0) >= 1 ||
                                            net.lossSeverity === "warn"
                                          ? "text-amber-600 dark:text-amber-400"
                                          : "text-zinc-400 dark:text-zinc-500"
                                    }
                                  >
                                    {fm.loss(net.lossPct).text}
                                  </span>
                                )}
                              </span>
                            </>
                          ) : (
                            <span className="inline-flex items-baseline gap-1.5">
                              {cfg.home.fields.latency && (
                                <span
                                  className={
                                    net.latencySeverity === "warn" ||
                                    net.latencySeverity === "critical"
                                      ? severityTone(net.latencySeverity).text
                                      : "text-zinc-900 dark:text-zinc-100"
                                  }
                                >
                                  <NumCell value={fm.latency(net.latencyMs)} />
                                </span>
                              )}
                              {cfg.home.fields.packetLoss && (
                                <span
                                  className={
                                    (net.lossPct ?? 0) >= 3 ||
                                    net.lossSeverity === "critical"
                                      ? "text-rose-600 dark:text-rose-400"
                                      : (net.lossPct ?? 0) >= 1 ||
                                          net.lossSeverity === "warn"
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-zinc-400 dark:text-zinc-500"
                                  }
                                >
                                  {fm.loss(net.lossPct).text}
                                </span>
                              )}
                            </span>
                          )
                        ) : (
                          <span className="text-zinc-400 dark:text-zinc-500">
                            --
                          </span>
                        )}
                      </td>
                    )}
                    <td className={`${rowPy} pl-2 pr-4 text-right`}>
                      <div className="inline-flex items-center gap-1.5">
                        {cfg.home.fields.expireTime &&
                          node.expiry.state !== "unset" && (
                            <span
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                                node.expiry.severity === "critical" ||
                                node.expiry.severity === "warn"
                                  ? severityTone(node.expiry.severity).badge
                                  : "border-transparent text-zinc-500 dark:text-zinc-400 bg-zinc-100/80 dark:bg-zinc-800/80"
                              }`}
                              title={fm.expiry(node.expiry, "date").fullText}
                            >
                              {fm.expiry(node.expiry, "remaining").text}
                            </span>
                          )}
                        <button
                          type="button"
                          onClick={() => ds.preferences.pinned.toggle(node.sid)}
                          title={isPinned ? "取消本机置顶" : "本机置顶此节点"}
                          aria-label={isPinned ? "取消置顶" : "置顶"}
                          aria-pressed={isPinned}
                          className={`cursor-pointer text-xs transition-colors ${
                            isPinned
                              ? "text-zinc-900 dark:text-zinc-100"
                              : "text-zinc-300 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400"
                          }`}
                        >
                          ★
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          data-carrier-lines={showCardCarrierLines}
          className={`grid portrait-grid ${
            compact
              ? "grid-cols-[repeat(auto-fill,minmax(min(100%,267px),1fr))] gap-3"
              : "grid-cols-[repeat(auto-fill,minmax(min(100%,296px),1fr))] gap-4"
          }`}
        >
          {nodes.map((node, i) => {
            const old = previousCards?.[i];
            const net = netMap[node.sid];
            const oldNet = deferred.network?.[node.sid];
            const defer =
              old &&
              node.sid === old.sid &&
              node.detailAvailability === old.detailAvailability &&
              node.online === old.online &&
              node.health.level === old.health.level &&
              net?.availability === oldNet?.availability;
            return (
              <Near key={node.sid}>
                <PulseCard
                  node={defer ? old : node}
                  net={defer ? oldNet : net}
                  pin={pinnedSet.has(node.sid)}
                  onPin={handleTogglePin}
                  isp={showCardCarrierLines}
                  recoveredAt={recoveries[node.sid]}
                />
              </Near>
            );
          })}
        </div>
      )}
    </div>
  );
}
