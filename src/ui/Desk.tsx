import { useEffect, useMemo, useState } from "react";
import { buildView, isoOf, shiftMonth, sumMonth } from "../lib/calc";
import { monthName, short } from "../lib/format";
import type { Portfolio } from "../lib/model";
import { advice, helpOf, signals } from "../lib/aide";
import { useStore } from "../lib/store";
import { AideView } from "./Aide";
import { Chip, Icon } from "./bits";
import { DayPanel } from "./DayPanel";
import { Evolution } from "./Evolution";
import { Home } from "./Home";
import { Month } from "./Month";
import { PortfolioForm } from "./PortfolioForm";
import { Spark } from "./Score";
import { SettingsView } from "./SettingsView";
import { Share } from "./Share";
import { Year } from "./Year";

type Page = "home" | "month" | "year" | "evolution" | "settings" | "aide";

const TABS: [Page, string][] = [["month", "Calendrier"], ["year", "Année"], ["evolution", "Évolution"]];

export function Desk() {
  const { data, update, pseudo, logout, toast } = useStore();
  const today = isoOf(new Date());
  const thisMonth = today.slice(0, 7);
  const [pid, setPid] = useState<string | null>(data.portfolios.length === 1 ? data.portfolios[0].id : null);
  const [page, setPage] = useState<Page>("home");
  const [day, setDay] = useState(today);
  const [form, setForm] = useState<"new" | Portfolio | null>(null);
  const [share, setShare] = useState(false);
  const [focus, setFocus] = useState(0);
  const month = day.slice(0, 7);

  const shown = page === "home" ? null : pid;
  const view = useMemo(() => buildView(data, shown), [data, shown]);
  const nets = useMemo(() => {
    const ids = [null, ...data.portfolios.map((p) => p.id)];
    return new Map(ids.map((id) => {
      const v = buildView(data, id);
      return [id, { net: sumMonth(v.days, thisMonth).net, view: v }];
    }));
  }, [data, thisMonth]);

  const goMonth = (key: string) => {
    if (key > thisMonth) key = thisMonth;
    const [y, m] = key.split("-").map(Number);
    setDay(key === thisMonth ? today : isoOf(new Date(y, m, 0)));
  };

  const write = () => {
    if (page === "home") setDay(today);
    setPage("month");
    setFocus((f) => f + 1);
  };

  const warn = useMemo(() => helpOf(data).on && advice(signals(data, today), helpOf(data)).some((a) => a.level === "warn"), [data, today]);

  useEffect(() => {
    const go = () => setPage("aide");
    addEventListener("tapis:aide", go);
    return () => removeEventListener("tapis:aide", go);
  }, []);

  // N : aller directement à la saisie
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.ctrlKey || e.altKey || e.metaKey || form || document.querySelector(".over")) return;
      if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      write();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [form, page]);

  const save = (p: Portfolio) => {
    const isNew = !data.portfolios.some((x) => x.id === p.id);
    update((d) => ({ ...d, portfolios: isNew ? [...d.portfolios, p] : d.portfolios.map((x) => (x.id === p.id ? p : x)) }));
    if (isNew) {
      setPid(p.id);
      setPage("month");
    }
    setForm(null);
  };

  const remove = (p: Portfolio) => {
    const left = data.portfolios.filter((x) => x.id !== p.id);
    update((d) => ({ ...d, portfolios: d.portfolios.filter((x) => x.id !== p.id), entries: d.entries.filter((e) => e.pid !== p.id) }));
    setPid(left.length === 1 ? left[0].id : null);
    setForm(null);
    toast({ text: `${p.name} supprimé` });
  };

  if (!data.portfolios.length) return <main className="first"><PortfolioForm first onSave={save} /></main>;

  const own = data.portfolios.find((p) => p.id === pid);
  const choose = (id: string | null) => {
    setPid(id);
    if (page === "settings" || page === "home" || page === "aide") setPage("month");
  };
  const net = (id: string | null) => {
    const n = nets.get(id)!;
    return <em className={n.net > 0 ? "up" : n.net < 0 ? "down" : ""}>{n.net ? short(n.net, n.view.rules.currency) : "0"}</em>;
  };

  const here = (id: string | null) => pid === id && page !== "settings" && page !== "home" && page !== "aide";
  const step = page === "year" ? 12 : 1;
  const atEnd = page === "year" ? month.slice(0, 4) >= today.slice(0, 4) : month >= thisMonth;

  return (
    <div className="desk">
      <nav className="rail" aria-label="Portfolios">
        <div className="plist">
          <button className="homebtn" aria-current={page === "home"} onClick={() => setPage("home")}><Icon name="home" size={22} /> Accueil</button>
          {data.portfolios.length > 1 && (
            <button aria-current={here(null)} onClick={() => choose(null)}>
              <Chip kind="all" color="#c3ccc7" /><span><b>Tout</b>{net(null)}</span><Spark view={nets.get(null)!.view} today={today} />
            </button>
          )}
          {data.portfolios.map((p) => (
            <button key={p.id} aria-current={here(p.id)} onClick={() => choose(p.id)}>
              <Chip kind={p.kind} color={p.color} /><span><b>{p.name}</b>{net(p.id)}</span><Spark view={nets.get(p.id)!.view} today={today} />
            </button>
          ))}
          <button className="addp" onClick={() => setForm("new")}><Icon name="plus" /> Nouveau portfolio</button>
        </div>
        <div className="railfoot">
          <button aria-current={page === "aide"} onClick={() => setPage("aide")}><Icon name="help" /> Aide {warn && <i className="dot" aria-label="Un conseil t'attend" />}</button>
          <button aria-current={page === "settings"} onClick={() => setPage("settings")}><Icon name="gear" /> Réglages</button>
          <button onClick={logout}><Icon name="lock" /> <span className="cut">Déconnecter {pseudo}</span></button>
        </div>
      </nav>

      {page === "settings" ? <SettingsView /> : page === "aide" ? <AideView /> : (
        <main className="board">
          {page !== "home" && <div className="bar">
            <div className="monthnav">
              <button className="icon" aria-label={page === "year" ? "Année précédente" : "Mois précédent"} onClick={() => goMonth(shiftMonth(month, -step))}><Icon name="left" /></button>
              <h1 key={page === "year" ? month.slice(0, 4) : month}>{page === "year" ? month.slice(0, 4) : monthName(month)}</h1>
              <button className="icon" aria-label={page === "year" ? "Année suivante" : "Mois suivant"} disabled={atEnd} onClick={() => goMonth(shiftMonth(month, step))}><Icon name="right" /></button>
              {day !== today && <button className="txt" onClick={() => setDay(today)}>Aujourd'hui</button>}
            </div>
            <div className="seg">
              {TABS.map(([k, t]) => <button key={k} aria-pressed={page === k} onClick={() => setPage(k)}>{t}</button>)}
            </div>
            <button className="icon" aria-label="Partager une image" title="Partager une image" onClick={() => setShare(true)}><Icon name="share" /></button>
            {own && <button className="icon" aria-label={`Modifier ${own.name}`} title="Modifier ce portfolio" onClick={() => setForm(own)}><Icon name="edit" /></button>}
          </div>}
          {view.missing.length > 0 && (
            <p className="notice">
              Pas compté ici, il manque un cours : {view.missing.map((p) => `${p.name} (${p.currency})`).join(", ")}.{" "}
              <button onClick={() => setPage("settings")}>L'ajouter dans les réglages</button>
            </p>
          )}
          {page === "home" ? (
            <Home data={data} view={view} today={today} onWrite={write} onOpen={(id, d) => { setPid(id); setDay(d ?? today); setPage("month"); }} />
          ) : page === "year" ? (
            <Year view={view} year={month.slice(0, 4)} today={today} kind={own?.kind} onDay={(d) => { setDay(d); setPage("month"); }} onMonth={(m) => { goMonth(m); setPage("month"); }} />
          ) : page === "month" ? (
            <div className="split">
              <Month view={view} month={month} day={day} today={today} kind={own?.kind} onDay={setDay} onEnter={write} />
              <DayPanel view={view} day={day} today={today} own={own} focus={focus} onDay={setDay} />
            </div>
          ) : (
            <Evolution view={view} month={month} today={today} all={!own} pid={pid} kind={own?.kind} onMonth={goMonth} />
          )}
        </main>
      )}

      {share && <Share view={view} own={own} day={day} onClose={() => setShare(false)} />}

      {form && (
        <div className="over" role="dialog" aria-modal="true" onMouseDown={(e) => e.target === e.currentTarget && setForm(null)}>
          <PortfolioForm
            initial={form === "new" ? undefined : form}
            hasEntries={form !== "new" && data.entries.some((e) => e.pid === form.id)}
            onSave={save}
            onCancel={() => setForm(null)}
            onDelete={form === "new" ? undefined : () => remove(form)}
          />
        </div>
      )}
    </div>
  );
}
