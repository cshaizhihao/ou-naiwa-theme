import { useEffect, useRef, useState } from "react";
import {
  getSdk,
  type LayoutWidthMode,
  useLayoutWidth,
  useThemeSettings,
  useConfig,
  useStore
} from "../sdk";

const WIDTH_OPTIONS: Array<{ id: LayoutWidthMode; label: string }> = [
  { id: "focused", label: "紧凑" },
  { id: "adaptive", label: "默认" },
  { id: "full", label: "超宽" }
];

/** 明暗偏好由 SDK 保存；页面宽度使用本主题独立存储。 */
export function AppearanceMenu() {
  const ds = getSdk();
  const settings = useThemeSettings();
  const cfg = useConfig();
  const color = useStore(ds.colorMode);
  const { effective: layoutWidth, setOverride: setLayoutWidth, resetOverride } = useLayoutWidth();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); boxRef.current?.querySelector("button")?.focus(); }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="appearance-menu relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="显示设置"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
      >
        {(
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
            className="shrink-0 text-zinc-400"
          >
            <path d="M13.5 9.8A5.5 5.5 0 0 1 6.2 2.5a5.5 5.5 0 1 0 7.3 7.3Z" />
          </svg>
        )}
        <span>显示</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="显示设置"
          className="ds-popover absolute right-0 top-10 z-50 w-60 rounded-xl border p-3 shadow-2xl shadow-black/15 dark:shadow-black/60"
        >
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">明暗模式</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5">
            {([
              ["light", "浅色"], ["dark", "深色"], ["system", "跟随系统"]
            ] as const).map(([mode, label]) => (
              <button key={mode} type="button" aria-pressed={color.preference === mode}
                onClick={() => ds.colorMode.set(mode)}
                className="rounded-md py-1 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">页面宽度</p>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-0.5">
              {WIDTH_OPTIONS.map((opt) => {
                const active = layoutWidth === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    data-ds-layout-toggle="1"
                    onClick={() =>
                      setLayoutWidth(opt.id === settings.layoutWidth ? "default" : opt.id)
                    }
                    className={`rounded-md py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 border-t border-zinc-100 dark:border-zinc-800 pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                ds.colorMode.set(cfg.appearance.defaultMode);
                resetOverride();
              }}
              className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              恢复站点默认
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
