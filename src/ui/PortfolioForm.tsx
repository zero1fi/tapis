import { useState, type FormEvent } from "react";
import { parseAmount } from "../lib/calc";
import { symbol, typed } from "../lib/format";
import { COLORS, defaultRules, KINDS, uid, type Kind, type Portfolio } from "../lib/model";
import { Chip, CurrencyField, Field, Icon } from "./bits";

interface Props {
  initial?: Portfolio;
  first?: boolean;
  hasEntries?: boolean;
  onSave: (p: Portfolio) => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

/** Sert au premier lancement, à l'ajout et à la modification d'un portfolio. */
export function PortfolioForm({ initial, first, hasEntries, onSave, onCancel, onDelete }: Props) {
  const start = initial ?? { ...defaultRules("EUR"), limit: null, capital: null };
  const [kind, setKind] = useState<Kind | null>(initial?.kind ?? null);
  const [name, setName] = useState(initial?.name ?? "");
  const [color, setColor] = useState(initial?.color ?? COLORS[0]);
  const [currency, setCurrency] = useState(initial?.currency ?? "EUR");
  const [limit, setLimit] = useState(typed(start.limit));
  const [capital, setCapital] = useState(typed(start.capital ?? null));
  const [neutral, setNeutral] = useState(typed(start.neutral));
  const [big, setBig] = useState(typed(start.big));
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);

  const pick = (k: Kind) => {
    if (!kind || name === KINDS[kind].name) setName(KINDS[k].name);
    if (!kind || color === KINDS[kind].color) setColor(KINDS[k].color);
    setKind(k);
  };

  const changeCurrency = (c: string) => {
    const before = defaultRules(currency);
    const after = defaultRules(c);
    if (neutral === typed(before.neutral)) setNeutral(typed(after.neutral));
    if (big === typed(before.big)) setBig(typed(after.big));
    setCurrency(c);
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!kind) return;
    const [l, n, b, cap] = [limit, neutral, big, capital].map(parseAmount);
    if (!name.trim()) return setError("Donne un nom à ce portfolio.");
    if (currency.length < 2) return setError("Indique le code de la devise.");
    if (l === null || n === null || b === null || cap === null) return setError("Un des montants n'est pas un nombre.");
    if (b > 0 && b <= n) return setError("Le gros win doit dépasser le seuil du jaune.");
    onSave({ id: initial?.id ?? uid(), kind, name: name.trim(), color, currency, limit: l || null, neutral: n, big: b, capital: cap || null });
  }

  const unit = symbol(currency);

  return (
    <form className="pform" onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel?.()}>
      <header>
        <h1>{initial ? "Modifier le portfolio" : first ? "À quoi va servir ce suivi ?" : "Nouveau portfolio"}</h1>
        {onCancel && <button type="button" className="icon" aria-label="Fermer" onClick={onCancel}><Icon name="close" /></button>}
      </header>
      <div className="pcols">
        <div className="kinds" role="radiogroup" aria-label="Type d'activité">
          {(Object.keys(KINDS) as Kind[]).map((k, i) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className="kind" style={{ animationDelay: `${i * 50}ms` }} onClick={() => pick(k)}>
              <Chip kind={k} color={KINDS[k].color} size={44} />
              <span><b>{KINDS[k].title}</b><small>{KINDS[k].hint}</small></span>
            </button>
          ))}
        </div>
        {kind ? (
          <div className="pdetails">
            <Field label="Nom" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            <div className="field">
              <span className="lbl">Couleur du jeton</span>
              <div className="swatches">
                {COLORS.map((c, i) => (
                  <button key={c} type="button" aria-label={`Couleur ${i + 1}`} aria-pressed={c === color} onClick={() => setColor(c)}><Chip kind={kind} color={c} size={34} /></button>
                ))}
              </div>
            </div>
            <CurrencyField label="Devise" value={currency} onChange={changeCurrency} />
            {hasEntries && currency !== initial?.currency && <p className="hint">Les montants déjà notés gardent le même chiffre, ils ne sont pas convertis.</p>}
            <Field label="Capital de départ" inputMode="decimal" unit={unit} value={capital} onChange={(e) => setCapital(e.target.value)} placeholder="Pas de suivi du solde" hint={kind === "savings" ? "Ce que tu mets de côté s'y ajoute tout seul." : "Si tu remets de l'argent, augmente ce montant."} />
            <Field label="Limite de perte par mois" inputMode="decimal" unit={unit} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="Pas de limite" hint="L'app te prévient à 80 %, puis quand tu l'atteins." />
            <div className="two">
              <Field label="Jaune jusqu'à ±" inputMode="decimal" unit={unit} value={neutral} onChange={(e) => setNeutral(e.target.value)} />
              <Field label="Gros win dès" inputMode="decimal" unit={unit} value={big} onChange={(e) => setBig(e.target.value)} />
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="actions">
              <button className="btn">{initial ? "Enregistrer" : "Créer le portfolio"}</button>
              {onDelete && !sure && <button type="button" className="btn ghost" onClick={() => setSure(true)}>Supprimer</button>}
              {onDelete && sure && <button type="button" className="btn danger" onClick={onDelete}>Oui, tout supprimer</button>}
            </div>
            {sure && <p className="hint">Le portfolio et toutes ses entrées seront effacés pour de bon.</p>}
          </div>
        ) : (
          <p className="pempty">Choisis une activité. Tu pourras en ajouter d'autres ensuite, chacune avec son calendrier.</p>
        )}
      </div>
    </form>
  );
}
