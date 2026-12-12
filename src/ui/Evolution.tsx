import { useMemo, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { bankroll, bestStreak, breakdown, buildView, cumulative, dayStats, shiftMonth, sumDays, sumMonth, type View } from "../lib/calc";
import { dayShort, money, monthName, monthShort, percent, short } from "../lib/format";
import { KINDS, type Kind } from "../lib/model";
import { useStore } from "../lib/store";
import { Chip, useWidth } from "./bits";

interface Props {
  view: View;
  month: string;
  today: string;
  all: boolean;
  pid: string | null;
  kind?: Kind;
  onMonth: (m: string) => void;
}

const RANGES = [["1", "Ce mois"], ["3", "3 mois"], ["12", "12 mois"], ["0", "Depuis le début"]] as const;
const L = 76, R = 16, T = 12, B = 28;

/** Graduations rondes qui couvrent min et max, zéro compris. */
function ticks(min: number, max: number): number[] {
  const span = max - min || 1;
  const p = 10 ** Math.floor(Math.log10(span / 4));
  const step = [1, 2, 5, 10].map((x) => x * p).find((x) => span / x <= 4)!;
  const out: number[] = [];
  for (let i = Math.floor(min / step); i <= Math.ceil(max / step); i++) out.push(i * step);
  return out.length > 1 ? out : [0, step];
}

export function Curve({ view, from, to, height: H = 260 }: { view: View; from: string; to: string; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pts = useMemo(() => cumulative(view.days, from, to), [view, from, to]);
  const c = view.rules.currency;
  const end = pts.length - 1;
  const totals = pts.map((p) => p.total);
  const tk = ticks(Math.min(0, ...totals), Math.max(0, ...totals));
  const lo = tk[0], hi = tk[tk.length - 1];
  const x = (i: number) => L + (end < 1 ? 0.5 : i / end) * (w - L - R);
  const y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.total).toFixed(1)}`).join("");
  const area = `${line}L${x(end)} ${y(0)}L${x(0)} ${y(0)}Z`;
  const i = hover === null ? null : Math.max(0, Math.min(end, hover));
  const at = i === null ? null : pts[i];
  const marks = end < 1 ? [0] : [...new Set([0, 0.25, 0.5, 0.75, 1].map((k) => Math.round(k * end)))];

  const move = (e: MouseEvent<HTMLDivElement>) => {
    const left = e.currentTarget.getBoundingClientRect().left;
    setHover(Math.round(((e.clientX - left - L) / (w - L - R)) * end));
  };
  const key = (e: KeyboardEvent) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(end, (i ?? end) + by)));
  };

  return (
    <div
      className="plot" ref={ref} style={{ height: H }} tabIndex={0} role="img" onMouseMove={move} onKeyDown={key}
      onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}
      aria-label={`Net cumulé du ${dayShort(from)} au ${dayShort(to)} : ${money(totals[end], c, true)}`}
    >
      {w > 0 && (
        <svg width={w} height={H} key={from + to}>
          <defs>
            <clipPath id="above"><rect width={w} height={y(0)} /></clipPath>
            <clipPath id="below"><rect y={y(0)} width={w} height={H} /></clipPath>
          </defs>
          {tk.map((v) => (
            <g key={v}>
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className={v === 0 ? "zero" : "gridl"} />
              <text x={L - 10} y={y(v) + 4} textAnchor="end">{v === 0 ? "0" : short(v, c)}</text>
            </g>
          ))}
          {marks.map((m, k) => (
            <text key={m} x={x(m)} y={H - 6} textAnchor={end < 1 ? "middle" : k === 0 ? "start" : k === marks.length - 1 ? "end" : "middle"}>
              {dayShort(pts[m].date).replace(/ \d{4}$/, "")}
            </text>
          ))}
          <g className="reveal">
            <path d={area} clipPath="url(#above)" className="fg" />
            <path d={area} clipPath="url(#below)" className="fl" />
            <path d={line} className="ln" />
          </g>
          {at && (
            <g>
              <line x1={x(i!)} x2={x(i!)} y1={T} y2={H - B} className="cross" />
              <circle cx={x(i!)} cy={y(at.total)} r={5} className="dot" />
            </g>
          )}
        </svg>
      )}
      {at && (
        <div className="tip" style={{ left: Math.max(90, Math.min(w - 90, x(i!))), top: y(at.total) > 100 ? y(at.total) - 88 : y(at.total) + 14 }}>
          <b>{money(at.total, c, true)}</b>
          <span>{dayShort(at.date)}</span>
          <span>Ce jour : {money(at.net, c, true)}</span>
        </div>
      )}
    </div>
  );
}

function Bars({ view, month, today, onMonth }: Pick<Props, "view" | "month" | "today" | "onMonth">) {
  const last = today.slice(0, 7);
  const end = month > shiftMonth(last, -12) ? last : month;
  const keys = Array.from({ length: 12 }, (_, i) => shiftMonth(end, i - 11));
  const nets = keys.map((k) => sumMonth(view.days, k).net);
  const up = Math.max(0, ...nets);
  const down = Math.max(0, ...nets.map((n) => -n));
  const span = up + down || 1;
  const c = view.rules.currency;
  return (
    <div className="bars" style={{ "--up": `${up / span}fr`, "--down": `${down / span}fr` } as CSSProperties}>
      {keys.map((k, i) => {
        const n = nets[i];
        return (
          <button key={k} aria-pressed={k === month} onClick={() => onMonth(k)} aria-label={`${monthName(k)} : ${money(n, c, true)}`}>
            <span className="half top">{n > 0 && <i style={{ height: `${(n / up) * 100}%` }} />}</span>
            <span className="half bot">{n < 0 && <i style={{ height: `${(-n / down) * 100}%` }} />}</span>
            <small>{monthShort(k)}</small>
            <span className="tip"><b>{money(n, c, true)}</b><span>{monthName(k)}</span></span>
          </button>
        );
      })}
    </div>
  );
}

function Slices({ title, empty, list, c }: { title: string; empty: string; list: ReturnType<typeof breakdown>; c: string }) {
  const peak = Math.max(1e-9, ...list.map((s) => Math.abs(s.net)));
  return (
    <div className="card">
      <h2>{title}</h2>
      {list.length ? (
        <ul className="slices">
          {list.slice(0, 8).map((s) => (
            <li key={s.name}>
              <b>{s.name}</b>
              <span className={s.net > 0 ? "up" : s.net < 0 ? "down" : ""}>{money(s.net, c, true)}</span>
              <i aria-hidden="true"><i className={s.net < 0 ? "l" : "g"} style={{ width: `${(Math.abs(s.net) / peak) * 50}%` }} /></i>
              <small>{s.count} {s.count > 1 ? "entrées" : "entrée"}</small>
            </li>
          ))}
        </ul>
      ) : <p>{empty}</p>}
    </div>
  );
}

export function Evolution({ view, month, today, all, pid, kind = "casino", onMonth }: Props) {
  const { data } = useStore();
  const bank = useMemo(() => bankroll(data, pid), [data, pid]);
  const [range, setRange] = useState("1");
  const c = view.rules.currency;
  const words = KINDS[kind];

  if (!view.days.size) return <p className="nothing">La courbe apparaîtra dès ta première entrée.</p>;

  const now = month === today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const to = now ? today : `${month}-${new Date(y, m, 0).getDate()}`;
  const firstDay = [...view.days.keys()].sort()[0];
  let from = range === "0" ? firstDay : `${shiftMonth(month, 1 - Number(range))}-01`;
  if (from > to) from = `${month}-01`;

  // Mois en cours : on compare avec le mois dernier arrêté au même jour
  const prevKey = shiftMonth(month, -1);
  const cut = now ? today.slice(8) : "31";
  const prev = new Map([...view.days].filter(([d]) => d.startsWith(prevKey) && d.slice(8) <= cut));
  const a = sumMonth(view.days, month);
  const b = sumDays(prev, () => true);
  const sa = dayStats(view.days, month);
  const sb = dayStats(prev, prevKey);
  const rec = dayStats(view.days, "");
  const rows: [string, number, number, boolean][] = [["Net", a.net, b.net, true], [words.won, a.won, b.won, false], [words.lost, a.lost, b.lost, false], [words.staked, a.staked, b.staked, false]];

  return (
    <section className="evo">
      <div className="card wide">
        <div className="cardhead">
          <h2>Net cumulé</h2>
          <div className="seg">{RANGES.map(([k, t]) => <button key={k} aria-pressed={range === k} onClick={() => setRange(k)}>{t}</button>)}</div>
        </div>
        <Curve view={view} from={from} to={to} />
      </div>
      {bank && (
        <div className="card wide">
          <h2>Solde</h2>
          <dl className="bank">
            <div><dt>Solde actuel</dt><dd>{money(bank.balance, c)}</dd></div>
            <div><dt>Argent mis</dt><dd>{money(bank.invested, c)}</dd></div>
            <div><dt>Rendement</dt><dd className={bank.pct > 0 ? "up" : bank.pct < 0 ? "down" : ""}>{percent(bank.pct)}</dd></div>
            <div><dt>Pire baisse depuis un sommet</dt><dd>{bank.dip ? `${money(-bank.dip, c)} (${percent(-bank.dipPct)})` : "Aucune"}</dd></div>
          </dl>
          {all && data.portfolios.some((p) => !p.capital) && <p className="hint">Seuls les portfolios avec un capital de départ sont comptés ici.</p>}
        </div>
      )}
      <Slices title="Par plateforme" empty="Indique la plateforme en notant une entrée pour voir où tu gagnes." list={breakdown(view, "platform", from, to)} c={c} />
      <Slices title="Par étiquette" empty="Ajoute des étiquettes comme slots ou live pour comparer." list={breakdown(view, "tags", from, to)} c={c} />
      <div className="card wide">
        <h2>Net par mois</h2>
        <Bars view={view} month={month} today={today} onMonth={onMonth} />
      </div>
      <div className="card">
        <h2>Comparé au mois d'avant</h2>
        <table>
          <thead><tr><td /><th scope="col">{monthName(month).split(" ")[0]}</th><th scope="col">{monthName(prevKey).split(" ")[0]}{now && ` au ${Number(cut)}`}</th></tr></thead>
          <tbody>
            {rows.map(([label, p, q, s]) => <tr key={label}><th scope="row">{label}</th><td>{money(p, c, s)}</td><td>{money(q, c, s)}</td></tr>)}
            <tr><th scope="row">Jours gagnants</th><td>{sa.up} sur {sa.up + sa.down}</td><td>{sb.up} sur {sb.up + sb.down}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="card">
        <h2>Records</h2>
        <dl className="recs">
          <div><dt>Meilleur jour</dt><dd>{rec.best ? <><b className="up">{money(rec.best[1].net, c, true)}</b><span>{dayShort(rec.best[0])}</span></> : "Aucun"}</dd></div>
          <div><dt>Pire jour</dt><dd>{rec.worst ? <><b className="down">{money(rec.worst[1].net, c, true)}</b><span>{dayShort(rec.worst[0])}</span></> : "Aucun"}</dd></div>
          <div><dt>Plus longue série gagnante</dt><dd><b>{bestStreak(view.days)}</b><span>{bestStreak(view.days) > 1 ? "jours notés d'affilée" : "jour noté"}</span></dd></div>
        </dl>
      </div>
      {all && (
        <div className="card wide">
          <h2>{monthName(month)} par portfolio</h2>
          <table>
            <thead><tr><td /><th scope="col">Net</th><th scope="col">Gagné</th><th scope="col">Perdu</th></tr></thead>
            <tbody>
              {data.portfolios.map((p) => {
                const s = sumMonth(buildView(data, p.id).days, month);
                return (
                  <tr key={p.id}>
                    <th scope="row"><Chip kind={p.kind} color={p.color} size={22} /> {p.name}</th>
                    <td className={s.net > 0 ? "up" : s.net < 0 ? "down" : ""}>{money(s.net, p.currency, true)}</td>
                    <td>{money(s.won, p.currency)}</td>
                    <td>{money(s.lost, p.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
