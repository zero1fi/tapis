import { useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { cumulative, round, shiftDay, type MonthStats, type Sum, type View } from "../lib/calc";
import { dayName, money } from "../lib/format";
import { KINDS, type Kind } from "../lib/model";
import { Digits } from "./bits";

export const sign = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "");

/** Les chiffres clés d'une période, avec la part de jours gagnants et perdants. */
export function Score({ label, total, stats, kind, c }: { label: string; total: Sum; stats: MonthStats; kind: Kind; c: string }) {
  const swing = stats.upSum + stats.downSum;
  const words = KINDS[kind];
  return (
    <>
      <div className="score">
        <div className={`net ${sign(total.net)}`}>
          <span>{label}</span>
          <strong><Digits text={money(total.net, c, true)} /></strong>
        </div>
        <dl>
          <div className="up"><dt>{words.won}</dt><dd>{money(total.won, c)}</dd></div>
          <div className="down"><dt>{words.lost}</dt><dd>{money(total.lost, c)}</dd></div>
          <div><dt>{words.staked}</dt><dd>{money(total.staked, c)}</dd></div>
        </dl>
      </div>
      <div className="ratio">
        <div className="track" aria-hidden="true">
          {stats.upSum > 0 && <i className="g" style={{ flexGrow: stats.upSum / swing }} />}
          {stats.downSum > 0 && <i className="l" style={{ flexGrow: stats.downSum / swing }} />}
        </div>
        <p>
          <span><b className="up">{stats.up}</b> {stats.up > 1 ? "jours gagnants" : "jour gagnant"}, {money(stats.upSum, c)}</span>
          <span><b className="down">{stats.down}</b> {stats.down > 1 ? "jours perdants" : "jour perdant"}, {money(stats.downSum, c)}</span>
        </p>
      </div>
    </>
  );
}

/** Petite courbe du net cumulé sur 30 jours. */
export function Spark({ view, today }: { view: View; today: string }) {
  const pts = cumulative(view.days, shiftDay(today, -29), today).map((p) => p.total);
  const lo = Math.min(0, ...pts);
  const hi = Math.max(0, ...pts);
  if (lo === hi) return null;
  const y = (v: number) => 2 + ((hi - v) / (hi - lo)) * 20;
  return (
    <svg className={`spark ${sign(pts[29])}`} width="50" height="24" viewBox="0 0 50 24" aria-hidden="true">
      <line x1="0" x2="50" y1={y(0)} y2={y(0)} />
      <polyline points={pts.map((p, i) => `${(i / 29) * 48 + 1},${y(p).toFixed(1)}`).join(" ")} />
    </svg>
  );
}

/** Détail d'un jour au survol. Les handlers se posent sur le conteneur des cases [data-day]. */
export function useDayTip(view: View, kind: Kind) {
  const [at, setAt] = useState<{ day: string; x: number; y: number; below: boolean } | null>(null);
  const bind = {
    onMouseOver: (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-day]");
      const day = el?.dataset.day;
      if (!el || !day || !view.days.has(day)) return setAt(null);
      const b = el.getBoundingClientRect();
      const below = b.top < 230;
      setAt({ day, x: Math.max(130, Math.min(innerWidth - 130, b.left + b.width / 2)), y: below ? b.bottom + 8 : b.top - 8, below });
    },
    onMouseLeave: () => setAt(null),
  };
  const s = at && view.days.get(at.day);
  const words = KINDS[kind];
  const c = view.rules.currency;
  const list = at ? view.entries.filter((e) => e.date === at.day) : [];
  const tip = at && s && createPortal(
    <div className={`daytip ${at.below ? "below" : ""}`} style={{ left: at.x, top: at.y }} aria-hidden="true">
      <span>{dayName(at.day)}</span>
      <b className={sign(s.net)}>{money(s.net, c, true)}</b>
      <dl>
        <div><dt>{words.won}</dt><dd>{money(s.won, c)}</dd></div>
        <div><dt>{words.lost}</dt><dd>{money(s.lost, c)}</dd></div>
        {s.staked > 0 && <div><dt>{words.staked}</dt><dd>{money(s.staked, c)}</dd></div>}
      </dl>
      {list.slice(0, 3).map((e) => {
        const text = [e.platform, ...(e.tags ?? []), e.note].filter(Boolean).join(", ");
        return text && <p key={e.id}><em>{text}</em> {money(round((e.won - e.lost) * view.rates.get(e.pid)!), c, true)}</p>;
      })}
      {list.length > 3 && <p>et {list.length - 3} de plus</p>}
    </div>,
    document.body,
  );
  return { bind, tip };
}
