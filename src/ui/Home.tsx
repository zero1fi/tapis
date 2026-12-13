import { useMemo } from "react";
import { bankroll, buildView, limitUse, round, shiftDay, shiftMonth, sumDays, sumMonth, type View } from "../lib/calc";
import { dayShort, money, percent } from "../lib/format";
import { advice, helpOf, signals } from "../lib/aide";
import type { Data } from "../lib/model";
import { AdviceList, openHelp } from "./Aide";
import { Chip, Digits, Icon } from "./bits";
import { Curve } from "./Evolution";
import { sign, Spark } from "./Score";

interface Props {
  data: Data;
  view: View;
  today: string;
  onWrite: () => void;
  onOpen: (pid: string | null, day?: string) => void;
}

export function Home({ data, view, today, onWrite, onOpen }: Props) {
  const c = view.rules.currency;
  const month = today.slice(0, 7);
  const total = sumMonth(view.days, month).net;
  const prevMonth = shiftMonth(month, -1);
  const before = sumDays(view.days, (d) => d.startsWith(prevMonth) && d.slice(8) <= today.slice(8));
  const diff = round(total - before.net);
  const [y, m, d] = today.split("-").map(Number);
  const monday = shiftDay(today, -((new Date(y, m - 1, d).getDay() + 6) % 7));
  const bank = useMemo(() => bankroll(data, null), [data]);
  const views = useMemo(() => new Map(data.portfolios.map((p) => [p.id, buildView(data, p.id)])), [data]);
  const last = useMemo(() => data.entries.map((e, i) => ({ e, i })).sort((a, b) => (a.e.date === b.e.date ? b.i - a.i : a.e.date < b.e.date ? 1 : -1)).slice(0, 7).map((x) => x.e), [data.entries]);
  const noted = data.entries.some((e) => e.date === today);
  const tips = useMemo(() => (helpOf(data).on ? advice(signals(data, today), helpOf(data)) : []), [data, today]);

  const facts: [string, number][] = [
    ["Aujourd'hui", view.days.get(today)?.net ?? 0],
    ["Cette semaine", sumDays(view.days, (x) => x >= monday && x <= today).net],
    ["Cette année", sumMonth(view.days, String(y)).net],
  ];

  return (
    <section className="home">
      <div className="hometop">
        <div className={`net ${sign(total)}`}>
          <span>{data.portfolios.length > 1 ? "Net du mois, tout compris" : "Net du mois"}</span>
          <strong><Digits text={money(total, c, true)} /></strong>
          {before.count > 0 && (
            <p>{diff === 0 ? "Pareil que" : <><b className={sign(diff)}>{money(Math.abs(diff), c)}</b> {diff > 0 ? "de mieux" : "de moins"} que</>} le mois dernier au même jour</p>
          )}
        </div>
        <div className="homeside">
          <button className="btn" onClick={onWrite}><Icon name="plus" /> {noted ? "Ajouter une entrée" : "Noter ma journée"}</button>
          <dl>
            {facts.map(([t, n]) => <div key={t}><dt>{t}</dt><dd className={sign(n)}>{money(n, c, true)}</dd></div>)}
            {bank && <div><dt>Solde suivi</dt><dd>{money(bank.balance, c)}</dd></div>}
          </dl>
        </div>
      </div>

      {tips.length > 0 && (
        <div className="card hometips">
          <AdviceList items={tips} limit={2} />
          <button className="txt" onClick={openHelp}>Tout voir dans l'aide</button>
        </div>
      )}

      <div className="card homecurve">
        <h2>Net cumulé sur 3 mois</h2>
        {view.days.size ? <Curve view={view} from={`${shiftMonth(month, -2)}-01`} to={today} height={200} /> : <p>La courbe apparaîtra dès ta première entrée.</p>}
      </div>

      <div className="homecols">
        <div className="card">
          <h2>Portfolios ce mois-ci</h2>
          <ul className="plines">
            {data.portfolios.map((p) => {
              const v = views.get(p.id)!;
              const net = sumMonth(v.days, month).net;
              const use = limitUse(net, p.limit);
              const b = bankroll(data, p.id);
              return (
                <li key={p.id}>
                  <button onClick={() => onOpen(p.id)}>
                    <Chip kind={p.kind} color={p.color} size={36} />
                    <span className="grow">
                      <b>{p.name}</b>
                      {b && <small>Solde {money(b.balance, p.currency)}, {percent(b.pct)}</small>}
                      {use && (
                        <span className={`limit ${use.part >= 1 ? "full" : use.part >= 0.8 ? "near" : ""}`}>
                          <span className="gauge"><i style={{ transform: `scaleX(${Math.min(1, use.part)})` }} /></span>
                          <small>{Math.floor(use.part * 100)} % de la limite</small>
                        </span>
                      )}
                    </span>
                    <Spark view={v} today={today} />
                    <strong className={sign(net)}>{money(net, p.currency, true)}</strong>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card">
          <h2>Dernières entrées</h2>
          {last.length ? (
            <ul className="plines">
              {last.map((e) => {
                const p = data.portfolios.find((x) => x.id === e.pid)!;
                const net = round(e.won - e.lost);
                return (
                  <li key={e.id}>
                    <button onClick={() => onOpen(p.id, e.date)}>
                      <Chip kind={p.kind} color={p.color} size={28} />
                      <span className="grow"><b>{e.platform || p.name}</b><small>{dayShort(e.date)}{e.note && `, ${e.note}`}</small></span>
                      <strong className={sign(net)}>{money(net, p.currency, true)}</strong>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p>Rien de noté pour l'instant.</p>}
        </div>
      </div>
    </section>
  );
}
