import { useEffect, useRef, useState } from "react";

// Rounded rectangle distance field. Encode the inward normal in R/G only
// around the bevel. The flat centre does not bend or filter the text.
function refraction(w: number, h: number, r: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const im = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - w / 2,
        dy = y + 0.5 - h / 2;
      const u = Math.max(0, Math.abs(dx) - w / 2 + r),
        v = Math.max(0, Math.abs(dy) - h / 2 + r);
      const len = Math.hypot(u, v),
        depth = Math.max(0, r - len),
        i = (y * w + x) * 4;
      const bend =
        len > 0 ? (125 * Math.pow(Math.max(0, 1 - depth / 16), 2)) / len : 0;
      im.data[i] = 128 - Math.sign(dx) * u * bend;
      im.data[i + 1] = 128 - Math.sign(dy) * v * bend;
      im.data[i + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  return c.toDataURL();
}
export function Lens({ enabled }: { enabled: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [map, set] = useState("");
  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!enabled || !el) return;
    let frame = 0,
      resize = 0;
    const motion = matchMedia(
      "(hover:hover) and (prefers-reduced-motion:no-preference)",
    );
    function move(e: PointerEvent) {
      if (!motion.matches || !el) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--px", `${e.clientX - box.x}px`);
        el.style.setProperty("--py", `${e.clientY - box.y}px`);
      });
    }
    el.addEventListener("pointermove", move, { passive: true });
    const ro = new ResizeObserver(() => {
      clearTimeout(resize);
      resize = window.setTimeout(() => {
        const { clientWidth: w, clientHeight: h } = el;
        if (w && h && w * h < 480000)
          set(refraction(w, h, parseFloat(getComputedStyle(el).borderRadius)));
      }, 120);
    });
    if (CSS.supports("backdrop-filter", "url(#ou-glass)") && "chrome" in window)
      ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(resize);
      el.removeEventListener("pointermove", move);
      ro.disconnect();
    };
  }, [enabled]);
  return (
    <svg ref={ref} aria-hidden="true" className="lens-map" width="0" height="0">
      <defs>
        {enabled && map && (
          <filter
            id="ou-glass"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={map}
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="lens"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lens"
              scale="36"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        )}
      </defs>
    </svg>
  );
}
