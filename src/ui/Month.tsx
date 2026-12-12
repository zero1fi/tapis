import type { CSSProperties, KeyboardEvent } from "react";
import { dayStats, limitUse, shiftDay, sumDays, sumMonth, tone, weeks, type View } from "../lib/calc";
import { dayName, money, short } from "../lib/format";
import type { Kind } from "../lib/model";
import { Score, sign, useDayTip } from "./Score";

interface Props {
  view: View;
  month: string;
  day: string;
  today: string;
  kind?: Kind;
  onDay: (d: string) => void;
  onEnter: () => void;
}

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export function Month({ view, month, day, today, kind = "casino", onDay, onEnter }: Props) {
  const { rules, days } = view;
  const c = rules.currency;
  const total = sumMonth(days, month);
  const { bind, tip } = useDayTip(view, kind);
  const use = limitUse(total.net, rules.limit);
  const grid = weeks(month);
  const peak = Math.max(1e-9, ...grid.flat().map((d) => Math.abs((d && days.get(d)?.net) || 0)));

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onEnter();
    }
    if (!STEP[e.key]) return;
    e.preventDefault();
    const next = shiftDay(day, STEP[e.key]);
    if (next > today) return;
    onDay(next);
    setTimeout(() => document.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
  };

  return (
    <section className="month">
      <Score label="Net du mois" total={total} stats={dayStats(days, month)} kind={kind} c={c} />

      {use && (
        <div className={`limit ${use.part >= 1 ? "full" : use.part >= 0.8 ? "near" : ""}`}>
          <p>
            <span>{use.part >= 1 ? "Limite du mois atteinte" : use.part >= 0.8 ? "Tu approches de ta limite" : "Limite de perte du mois"}</span>
            <span>{money(use.lost, c)} sur {money(rules.limit!, c)}</span>
          </p>
          <div className="gauge" role="progressbar" aria-label="Part de la limite déjà perdue" aria-valuenow={Math.round(use.part * 100)} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ transform: `scaleX(${Math.min(1, use.part)})` }} />
          </div>
        </div>
      )}

      <div className="cal" key={month} onKeyDown={onKey} {...bind} style={{ gridTemplateRows: `auto repeat(${grid.length}, minmax(56px, 1fr))` }}>
        {DAYS.map((d) => <span key={d} className="dow">{d}</span>)}
        <span className="dow">Semaine</span>
        {grid.flatMap((w, wi) => {
          const sum = sumDays(days, (d) => w.includes(d));
          const cells = w.map((d, i) => {
            if (!d) return <span key={`${wi}-${i}`} className="void" />;
            const s = days.get(d);
            const k = s ? 0.35 + 0.65 * Math.sqrt(Math.abs(s.net) / peak) : 0;
            return (
              <button
                key={d}
                data-day={d}
                className={`cell t-${tone(s, rules)} ${d === today ? "today" : ""}`}
                style={{ "--k": k, "--i": wi * 7 + i } as CSSProperties}
                aria-pressed={d === day}
                aria-label={`${dayName(d)}, ${s ? money(s.net, c, true) : "rien de noté"}`}
                tabIndex={d === day ? 0 : -1}
                disabled={d > today}
                onClick={() => onDay(d)}
                onDoubleClick={onEnter}
              >
                <small>{Number(d.slice(8))}</small>
                {s && <b>{short(s.net, c, true)}</b>}
              </button>
            );
          });
          return [...cells, <span key={`w${wi}`} className={`week ${sign(sum.net)}`}>{sum.count ? short(sum.net, c) : ""}</span>];
        })}
      </div>
      {tip}
    </section>
  );
}
