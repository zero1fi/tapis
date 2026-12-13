import { useEffect, useRef } from "react";

const LAST = 2800;
const COLORS = ["#ffd05c", "#f3b83a", "#efe9da", "#1b8a5f", "#d63d5b"];

/** Un jeton dessiné une fois, puis copié pour chaque particule. */
function stamp(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 80;
  const x = c.getContext("2d")!;
  const disc = (r: number, fill: string) => {
    x.beginPath();
    x.arc(40, 40, r, 0, 7);
    x.fillStyle = fill;
    x.fill();
  };
  disc(39, color);
  x.lineWidth = 11;
  x.strokeStyle = color === "#efe9da" ? "#1b8a5f" : "#fff6de";
  x.setLineDash([17.8, 17.8]);
  x.beginPath();
  x.arc(40, 40, 33.5, 0, 7);
  x.stroke();
  disc(25, "rgba(0,0,0,.28)");
  disc(22, color);
  return c;
}

/** Gros win : des jetons jaillissent des deux côtés et retombent. */
export function Party({ text, onDone }: { text: string; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const x = cv.getContext("2d")!;
    const k = devicePixelRatio;
    const W = innerWidth, H = innerHeight;
    cv.width = W * k;
    cv.height = H * k;
    const stamps = COLORS.map(stamp);
    const bits = Array.from({ length: 90 }, (_, i) => {
      const left = i % 2 === 0;
      const up = (0.95 + Math.random() * 0.75) * H;
      return {
        img: stamps[i % stamps.length],
        born: Math.random() * 450,
        x: left ? -30 : W + 30,
        vx: (left ? 1 : -1) * W * (0.12 + Math.random() * 0.45),
        vy: -up,
        size: 22 + Math.random() * 30,
        spin: 3 + Math.random() * 8,
        turn: Math.random() * 6,
      };
    });
    const t0 = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const t = now - t0;
      x.setTransform(k, 0, 0, k, 0, 0);
      x.clearRect(0, 0, W, H);
      x.globalAlpha = Math.min(1, Math.max(0, (LAST - t) / 400));
      for (const b of bits) {
        const s = (t - b.born) / 1000;
        if (s < 0) continue;
        const px = b.x + b.vx * s;
        const py = H * 0.95 + b.vy * s + 0.75 * H * s * s;
        x.save();
        x.translate(px, py);
        x.rotate(b.turn + s * 2);
        x.scale(1, Math.max(0.08, Math.abs(Math.cos(s * b.spin))));
        x.drawImage(b.img, -b.size / 2, -b.size / 2, b.size, b.size);
        x.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const end = setTimeout(onDone, LAST);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(end);
    };
  }, []);

  return (
    <div className="party" role="status">
      <canvas ref={ref} />
      <p><span>Gros win</span><strong>{text}</strong><small>Retire-en une partie avant de rejouer</small></p>
    </div>
  );
}
