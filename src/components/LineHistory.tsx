import { memo, useState } from "react";
import { getSdk, useConfig, useThemeSettings } from "../sdk";
import type { NetworkIspCurrent, NetworkBucket } from "../dstatus-theme";

// One gradient per carrier instead of mounting 61 × 3 × 24 DOM cells.
function color(b: NetworkBucket) {
  if (b.state === "unresponsive") return "var(--red)";
  if (b.state === "no-data" || b.latencyMs === null) return "var(--blank)";
  return b.severity === "warn" || b.severity === "critical"
    ? "var(--slow)"
    : "var(--fast)";
}
const Bands = memo(function Bands({ colors }: { colors: string }) {
  const list = colors.split(",");
  return (
    <span
      className="pulse-bands"
      style={
        colors
          ? {
              backgroundImage: `linear-gradient(to right,${list.map((c, i) => `${c} ${(i / list.length) * 100}% ${((i + 1) / list.length) * 100}%`).join(",")})`,
              maskSize: `${100 / list.length}% 100%`,
            }
          : undefined
      }
    />
  );
});
export function LineHistory({ lines }: { lines: NetworkIspCurrent[] }) {
  const f = useConfig().home.fields,
    fm = getSdk().format,
    settings = useThemeSettings();
  const [tip, set] = useState("");
  return (
    <div
      className="pulse-lines"
      onMouseLeave={() => set("")}
      onBlur={() => set("")}
    >
      {lines.map((line) => {
        const missing =
          line.targetCount === 0 &&
          line.state !== "loading" &&
          line.state !== "refresh-failed";
        const value = missing
          ? "未配置"
          : line.state === "loading"
            ? "读取中"
            : line.unresponsive
              ? "无响应"
              : line.state === "stale"
                ? "已过期"
                : line.state === "refresh-failed"
                  ? "刷新失败"
                  : f.latency
                    ? fm.latency(line.latencyMs).text
                    : fm.loss(line.lossPct).text;
        const samples = missing ? [] : line.trend24h;
        function read(x: number) {
          const b =
            samples[
              Math.min(
                samples.length - 1,
                Math.max(0, Math.floor(x * samples.length)),
              )
            ];
          if (!b) {
            set(`${line.isp} · ${missing ? "未配置" : "暂无历史数据"}`);
            return;
          }
          const text =
            b.state === "unresponsive"
              ? "无响应"
              : b.state === "no-data"
                ? "暂无数据"
                : [
                    f.latency && fm.latency(b.latencyMs).text,
                    f.packetLoss && `丢包 ${fm.loss(b.lossPct).text}`,
                  ]
                    .filter(Boolean)
                    .join(" · ");
          set(`${line.isp} ${fm.dateTime(b.startAt, "time").text} · ${text}`);
        }
        return (
          <div className="pulse-route" key={line.code}>
            <span title={line.isp}>{line.isp}</span>
            {settings.showSparklines && f.latency ? (
              <button
                type="button"
                aria-label={`${line.isp} 近24小时，当前 ${value}`}
                onPointerMove={(e) => {
                  if (e.pointerType === "mouse") {
                    const box = e.currentTarget.getBoundingClientRect();
                    read((e.clientX - box.x) / box.width);
                  }
                }}
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  read(e.detail ? (e.clientX - box.x) / box.width : 1);
                }}
              >
                <Bands colors={samples.map(color).join(",")} />
              </button>
            ) : (
              <span />
            )}
            <b>{value}</b>
          </div>
        );
      })}
      {tip && <output>{tip}</output>}
    </div>
  );
}
