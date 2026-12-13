import { useEffect, useMemo, useState } from "react";
import { advice, helpOf, signals, workTime, type Advice } from "../lib/aide";
import { isoOf, parseAmount } from "../lib/calc";
import { money, symbol, typed } from "../lib/format";
import { useStore } from "../lib/store";
import { Field, Icon } from "./bits";

/** Ouvre la page Aide depuis n'importe où. */
export const openHelp = () => dispatchEvent(new Event("tapis:aide"));

/** La carte qui apparaît après une perte notée. */
export function Tip({ title, text, onDone }: { title: string; text: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 14000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="losstip" role="status">
      <b>{title}</b>
      <p>{text}</p>
      <div>
        <button onClick={onDone}>Compris</button>
        <button onClick={() => { openHelp(); onDone(); }}>Voir l'aide</button>
      </div>
    </div>
  );
}

export function AdviceList({ items, limit }: { items: Advice[]; limit?: number }) {
  return (
    <ul className="advice">
      {items.slice(0, limit).map((a) => (
        <li key={a.id} className={a.level}><b>{a.title}</b><p>{a.text}</p></li>
      ))}
    </ul>
  );
}

const BEFORE = [
  "Joue seulement l'argent qui reste une fois le loyer, les courses et les factures payés.",
  "Avant de commencer, décide combien tu peux perdre et à quelle heure tu t'arrêtes.",
  "Un gain n'est pas un salaire. Sur la durée, le casino garde une part de chaque mise.",
  "Quand tu gagnes, retire une partie tout de suite, avant de rejouer.",
  "Pas de jeu quand tu es fatigué, que tu as bu, ou pour oublier une mauvaise journée.",
  "N'emprunte jamais pour jouer, même 20 € à un ami.",
  "Les jetons, les crédits et la crypto sont du vrai argent. Compte en euros.",
];

const SIGNS = [
  "Tu joues plus longtemps ou plus gros que prévu.",
  "Tu rejoues pour récupérer ce que tu as perdu.",
  "Tu caches à tes proches combien tu joues ou combien tu perds.",
  "Tu as emprunté, ou pris l'argent du loyer ou des courses, pour jouer.",
  "Tu penses au jeu quand tu fais autre chose.",
  "Tu es nerveux ou à cran quand tu ne peux pas jouer.",
  "Tu joues pour oublier un problème ou un coup de déprime.",
];

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setDone(true);
    setTimeout(() => setDone(false), 1600);
  };
  return (
    <button className="copy" onClick={copy} aria-label={`Copier ${label}`}>
      <span>{text}</span><Icon name={done ? "check" : "copy"} size={16} />
    </button>
  );
}

function Signs() {
  const [yes, setYes] = useState<Set<number>>(new Set());
  const n = yes.size;
  const flip = (i: number) => setYes((s) => {
    const t = new Set(s);
    if (!t.delete(i)) t.add(i);
    return t;
  });
  return (
    <div className="card">
      <h2>Les signes à surveiller</h2>
      <p>Coche ce qui t'est arrivé ces derniers mois. Rien n'est gardé.</p>
      <div className="signs">
        {SIGNS.map((s, i) => (
          <label key={s} className="check"><input type="checkbox" checked={yes.has(i)} onChange={() => flip(i)} /> {s}</label>
        ))}
      </div>
      <p className={`verdict ${n >= 3 ? "bad" : n ? "mid" : ""}`}>
        {n === 0 ? "Rien de coché. Refais le point dans un mois." : n < 3 ? "Quelques signes. Fixe une limite de perte et tiens-la, puis refais le point dans un mois." : "Plusieurs signes. Ça vaut le coup d'en parler à quelqu'un. L'appel est gratuit et anonyme, numéros juste en dessous."}
      </p>
    </div>
  );
}

function Worth() {
  const { data, update, toast } = useStore();
  const help = helpOf(data);
  const base = data.settings.base;
  const [hourly, setHourly] = useState(typed(help.hourly));
  const today = isoOf(new Date());
  const sig = useMemo(() => signals(data, today), [data, today]);
  const lost = Math.max(0, -sig.monthNet);
  const save = () => {
    const h = parseAmount(hourly);
    if (h === null) return;
    void update((d) => ({ ...d, settings: { ...d.settings, help: { ...helpOf(d), hourly: h || null } } }));
    toast({ text: h ? "Enregistré" : "Conversion désactivée" });
  };
  const time = workTime(lost, help.hourly);
  return (
    <div className="card">
      <h2>Garder la valeur de l'argent</h2>
      <p>Au casino, 50 € deviennent des crédits et on ne compte plus. Indique ce que tu gagnes en une heure de travail : Tapis traduira tes pertes en heures.</p>
      <Field
        label="Ce que tu gagnes par heure, net" inputMode="decimal" unit={symbol(base)} placeholder="Pas de conversion"
        hint="Au SMIC, c'est environ 9,50 € net de l'heure." value={hourly} onChange={(e) => setHourly(e.target.value)}
        onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
      {sig.any && (
        <p className="worth">
          {lost > 0
            ? <>Ce mois-ci : <b className="down">{money(lost, sig.currency)}</b> perdus{time && <>, soit <b>{time}</b></>}.</>
            : "Pas de perte ce mois-ci au casino et aux paris."}
        </p>
      )}
    </div>
  );
}

export function AideView() {
  const { data, update } = useStore();
  const help = helpOf(data);
  const today = isoOf(new Date());
  const sig = useMemo(() => signals(data, today), [data, today]);
  const list = advice(sig, help);

  return (
    <main className="board settings aide">
      <div className="bar"><h1>Aide</h1></div>
      <div className="cards">
        <div className="card wide now">
          <h2>Ton jeu en ce moment</h2>
          {sig.any ? (
            <>
              <dl>
                <div><dt>Jours joués sur 30</dt><dd className={sig.days30 >= 15 ? "down" : ""}>{sig.days30}</dd></div>
                <div><dt>Jours d'affilée</dt><dd className={sig.streak >= 5 ? "down" : ""}>{sig.streak}</dd></div>
                <div><dt>Net du mois</dt><dd className={sig.monthNet < 0 ? "down" : sig.monthNet > 0 ? "up" : ""}>{money(sig.monthNet, sig.currency, true)}</dd></div>
              </dl>
              {list.length ? <AdviceList items={list} /> : <p>Rien d'inquiétant dans ce que tu as noté. Continue à tout noter, même les petites pertes.</p>}
            </>
          ) : <p>Tu n'as pas de portfolio casino ou paris sportifs. Les conseils de cette page restent valables pour tout ce qui se joue avec de l'argent.</p>}
          <label className="check">
            <input type="checkbox" checked={help.on} onChange={(e) => update((d) => ({ ...d, settings: { ...d.settings, help: { ...helpOf(d), on: e.target.checked } } }))} />
            Me donner un conseil quand je note une perte
          </label>
        </div>

        <div className="card">
          <h2>Avant de jouer</h2>
          <ul className="rules">{BEFORE.map((b) => <li key={b}>{b}</li>)}</ul>
        </div>

        <Worth />
        <Signs />

        <div className="card talk">
          <h2>Parler à quelqu'un</h2>
          <div>
            <b>Joueurs Info Service, en France</b>
            <p>Tous les jours de 8 h à 2 h. Gratuit, anonyme, des gens formés qui ne jugent pas. Il y a aussi un tchat sur le site.</p>
            <Copy text="09 74 75 13 13" label="le numéro" />
            <Copy text="joueurs-info-service.fr" label="l'adresse du site" />
          </div>
          <div>
            <b>SOS Jeux, en Belgique</b>
            <p>Jour et nuit, gratuit.</p>
            <Copy text="0800 35 777" label="le numéro" />
          </div>
          <div>
            <b>Te faire interdire de jeu</b>
            <p>En France, l'ANJ t'interdit pour 3 ans de casino et de tous les sites agréés. La demande se fait en ligne.</p>
            <Copy text="interdictiondejeux.anj.fr" label="l'adresse" />
            <p>Les casinos crypto et les sites sans agrément français ne sont pas concernés. Pour eux, bloque les paiements de jeu dans l'appli de ta banque, ou installe BetBlocker, gratuit.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
