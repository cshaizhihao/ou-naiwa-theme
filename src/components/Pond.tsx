import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import { assetUrl } from "../assets";

function scatter(host: HTMLElement, x: number, y: number, count: number) {
  if (!Element.prototype.animate) return;
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count && host.childElementCount + i < 48; i++) {
    const p = document.createElement("i");
    const angle = ((i + Math.random() * 0.6) * Math.PI * 2) / count;
    const size = 3 + Math.random() * 5;
    const dx = Math.cos(angle) * (22 + Math.random() * 62);
    const dy = Math.sin(angle) * 38 - 56;
    p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    const a = p.animate([
      { transform: "translate(0,0) scale(1)", opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { transform: `translate(${dx}px,${dy}px) rotate(210deg) scale(.1)`, opacity: 0 },
    ], { duration: 620 + Math.random() * 450, easing: "cubic-bezier(.2,.55,.4,1)" });
    a.onfinish = a.oncancel = () => p.remove();
    fragment.append(p);
  }
  host.append(fragment);
}

/** Warm, animated Naiwa scene. The supplied WebM stickers are optional extras; the familiar mascot remains the hero. */
export const Pond = memo(function Pond({ lite }: { lite: boolean }) {
  const [reduce, setReduce] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [seen, setSeen] = useState(true);
  const [laughing, setLaughing] = useState(false);
  const [pressed, setPressed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const sparks = useRef<HTMLDivElement>(null);
  const laughAudio = useRef<HTMLAudioElement>(null);
  const active = !reduce && !lite;

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    mq.addEventListener("change", update);
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    if (stage.current) io.observe(stage.current);
    return () => { io.disconnect(); mq.removeEventListener("change", update); };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("pond-still", !active);
    if (!active) sparks.current?.replaceChildren();
    return () => {
      document.documentElement.classList.remove("pond-still");
    };
  }, [active]);
  useEffect(() => {
    if (!laughing || !active) {
      const audio = laughAudio.current;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      return;
    }
    const timer = window.setTimeout(() => setLaughing(false), 5000);
    return () => {
      window.clearTimeout(timer);
      const audio = laughAudio.current;
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, [active, laughing]);
  useEffect(() => {
    if (!active) return;
    const burst = (event: MouseEvent) => {
      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>(".lotus,.identity button,.pulse-tools button,.pulse-actions button")
        : null;
      if (!target || !sparks.current || target.matches(":disabled")) return;
      const box = target.getBoundingClientRect();
      scatter(sparks.current, event.detail ? event.clientX : box.x + box.width / 2, event.detail ? event.clientY : box.y + box.height / 2, target.matches(".lotus") ? 20 : 7);
    };
    document.addEventListener("click", burst, true);
    return () => document.removeEventListener("click", burst, true);
  }, [active]);

  return <>
    <div className="pond-scene" ref={stage} data-pause={!seen}>
      {active && <div className="drops" aria-hidden="true"><i /><i /><i /></div>}
      {active && (
        <div className="hero-orbit" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              style={{
                "--orbit-angle": `${(i * 360) / 28 + (i % 3) * 3}deg`,
                "--orbit-distance": `${44 + (i % 5) * 13}px`,
                "--orbit-delay": `${-(i * 0.42)}s`,
                "--orbit-size": `${i % 7 === 0 ? 5 : i % 3 === 0 ? 3.5 : 2.5}px`,
              } as CSSProperties}
            />
          ))}
        </div>
      )}
      <button
        type="button"
        className={`lotus${pressed ? " is-pressed" : ""}`}
        aria-label={laughing ? "捧腹大笑奶蛙，五秒后回到叶问奶蛙" : "叶问奶蛙，点击让它笑五秒"}
        aria-pressed={laughing}
        disabled={!active}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onClick={() => {
          setLaughing(true);
          const audio = laughAudio.current;
          if (audio) {
            audio.currentTime = 0;
            void audio.play().catch(() => undefined);
          }
        }}
      >
        <span className="wake" /><span className="wake" />
        <span className="naiwa-frame" aria-hidden="true">
          <img
            key={laughing ? "laugh" : "yewen"}
            className="naiwa-main-gif"
            src={assetUrl(laughing ? "stickers/naiwa-laugh.gif" : "stickers/naiwa-yewen.png")}
            alt=""
          />
          <span className="naiwa-fallback"><span className="naiwa" /></span>
        </span>
      </button>
    </div>
    <div className="pond-burst" ref={sparks} aria-hidden="true" />
    <audio ref={laughAudio} src={assetUrl("audio/naiwa-laugh.mp3")} preload="auto" aria-hidden="true" />
  </>;
});
