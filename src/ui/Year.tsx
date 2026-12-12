import type { CSSProperties } from "react";
import { dayStats, pad, sumMonth, tone, weeks, type View } from "../lib/calc";
import { dayName, money, monthName, short } from "../lib/format";
import type { Kind } from "../lib/model";
import { Score, sign, useDayTip } from "./Score";

interface Props {
  view: View;
  year: string;
  today: string;
  kind?: Kind;
  onDay: (d: string) => void;
  onMonth: (m: string) => void;
}

export function Year({ view, year, today, kind = "casino", onDay, onMonth }: Props) {
  const { days, rules } = view;
  const { bind, tip } = useDayTip(view, kind);
  const inYear = [...days].filter(([d]) => d.startsWith(year));
  const peak = Math.max(1e-9, ...inYear.map(([, s]) => Math.abs(s.net)));

  return (
    <section className="year" {...bind}>
      <Score label={`Net de ${year}`} total={sumMonth(days, year)} stats={dayStats(days, year)} kind={kind} c={rules.currency} />
      <div className="months" key={year}>
        {Array.from({ length: 12 }, (_, i) => {
          const key = `${year}-${pad(i + 1)}`;
          const total = sumMonth(days, key);
          const later = key > today.slice(0, 7);
          return (
            <div key={key} className={later ? "mini later" : "mini"} style={{ animationDelay: `${i * 30}ms` }}>
              <button disabled={later} onClick={() => onMonth(key)}>
                <b>{monthName(key).split(" ")[0]}</b>
                <span className={sign(total.net)}>{total.count ? short(total.net, rules.currency) : ""}</span>
              </button>
              <div className="dots">
                {weeks(key).flat().map((d, k) => {
                  if (!d) return <i key={k} />;
                  const s = days.get(d);
                  return (
                    <button
                      key={d} data-day={d} tabIndex={-1} disabled={d > today} onClick={() => onDay(d)}
                      className={`cell t-${tone(s, rules)} ${d === today ? "now" : ""}`}
                      style={{ "--k": s ? 0.6 + 0.9 * Math.sqrt(Math.abs(s.net) / peak) : 0 } as CSSProperties}
                      aria-label={`${dayName(d)}, ${s ? money(s.net, rules.currency, true) : "rien de noté"}`}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {tip}
    </section>
  );
}
