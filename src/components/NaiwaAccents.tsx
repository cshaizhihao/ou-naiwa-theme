import { memo, useEffect, useRef } from "react";
import { assetUrl } from "../assets";
import { useConfig } from "../sdk";

const accents = [
  ["naiwa-s065.webp", "睡眠探针"],
  ["naiwa-s058.webp", "在线节点"],
  ["naiwa-s057.webp", "实时观察"],
  ["naiwa-s056.webp", "运行手册"],
  ["naiwa-s055.webp", "值班记录"],
  ["naiwa-s048.webp", "异常回执"],
  ["naiwa-s047.webp", "待机提醒"],
  ["naiwa-s042.webp", "负载告警"],
] as const;

// Broad, slow coverage behind the cards; brighter particles stay near the edges.
const fields = [
  { count: 108, mobile: 72, pace: .000043, size: 8, hue: "239,214,118" },
  { count: 24, mobile: 8, pace: .000075, size: 17, hue: "255,233,140" },
] as const;

function glow(hue: string) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 48;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;
  const gradient = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  gradient.addColorStop(0, "#fff9cf");
  gradient.addColorStop(.15, `rgba(${hue},.92)`);
  gradient.addColorStop(.35, `rgba(${hue},.32)`);
  gradient.addColorStop(1, `rgba(${hue},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 48, 48);
  return sprite;
}

function startParticleField(back: HTMLCanvasElement | null, front: HTMLCanvasElement | null) {
  if (!back || !front) return;
  const layers = [back, front].map((canvas, i) => ({
    canvas, ctx: canvas.getContext("2d"), field: fields[i], sprite: glow(fields[i].hue),
  }));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, mobile = false;
  let frame = 0, lastFrame = -Infinity;
  let lastScroll = -Infinity, scrollY = window.scrollY, frontOpacity = 1;

  function onScroll() {
    const nextY = window.scrollY;
    if (Math.abs(nextY - scrollY) >= 8) lastScroll = performance.now();
    scrollY = nextY;
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    mobile = width <= 760;
    const pixelRatio = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.5);
    for (const { canvas, ctx } of layers) {
      canvas.width = Math.ceil(width * pixelRatio);
      canvas.height = Math.ceil(height * pixelRatio);
      ctx?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
  }

  function tick(time: number) {
    frame = requestAnimationFrame(tick);
    if (time - lastFrame < 32) return;
    lastFrame = time;
    const scrolling = time - lastScroll < 160;
    const targetOpacity = scrolling ? (mobile ? .08 : .34) : 1;
    frontOpacity += (targetOpacity - frontOpacity) * .23;
    for (const { ctx, field, sprite } of layers) {
      if (!ctx) continue;
      ctx.clearRect(0, 0, width, height);
      const isFront = field === fields[1];
      const count = mobile ? field.mobile : field.count;
      if (isFront && frontOpacity < .1) continue;
      for (let i = 0; i < count; i++) {
        const phase = (time * field.pace * (1 + (i % 7) * .09) + i * .618034) % 1;
        const xUnit = ((i * 53 + 19) % 107) / 107;
        const baseX = isFront ? (i % 2 ? 1 - xUnit * .24 : xUnit * .24) : xUnit;
        const x = width * baseX + Math.sin((phase + i) * 6.283) * (isFront ? 29 : 18);
        const y = height * (((i * 29 + 13) % 113) / 113) + (0.5 - phase) * (isFront ? 148 : 108);
        const size = field.size * (.60 + (i % 5) * .22);
        ctx.globalAlpha = Math.sin(phase * Math.PI) * (isFront ? .8 * frontOpacity : .52);
        ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
      }
    }
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    if (reduced.matches || document.visibilityState !== "visible") {
      for (const { ctx } of layers) ctx?.clearRect(0, 0, width, height);
      return;
    }
    resize();
    frame = requestAnimationFrame(tick);
  }

  syncMotion();
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", syncMotion);
  reduced.addEventListener("change", syncMotion);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", syncMotion);
    reduced.removeEventListener("change", syncMotion);
  };
}

/** Subtle transparent motion accents. They sit on the page perimeter so the data stays primary. */
export const NaiwaAccents = memo(function NaiwaAccents() {
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const lightweight = useConfig().themeSettings?.lightweight === true;
  useEffect(() => {
    if (!lightweight) return startParticleField(back.current, front.current);
  }, [lightweight]);
  return (
    <>
      <div className="naiwa-accent-field" aria-hidden="true">
        {!lightweight && <div className="naiwa-edge-light" />}
        {accents.map(([file, label], index) => (
          <span className={`naiwa-accent naiwa-accent-${index}`} key={file}>
            <img src={assetUrl(`stickers/${file}`)} alt="" loading="lazy" decoding="async" />
            <small>{label}</small>
          </span>
        ))}
        {!lightweight && <canvas ref={back} className="naiwa-particle-layer naiwa-particle-layer-back" />}
      </div>
      {!lightweight && <canvas ref={front} className="naiwa-particle-layer naiwa-particle-layer-front" aria-hidden="true" />}
    </>
  );
});
