import { useState, type FormEvent } from "react";
import { api, errorText } from "../lib/api";
import { parseAmount } from "../lib/calc";
import { symbol, typed } from "../lib/format";
import { defaultRules } from "../lib/model";
import { usedCurrencies, useStore } from "../lib/store";
import { RecoveryKey } from "./Auth";
import { CurrencyField, Field, Thresholds } from "./bits";
import { PrefsCard } from "./PrefsCard";
import { UpdateCard } from "./Update";

/** Avec un seul portfolio, règle directement ses couleurs : la vue « Tout » n'existe pas. */
function AllRules() {
  const { data, update, toast } = useStore();
  const solo = data.portfolios.length === 1 ? data.portfolios[0] : null;
  const s = solo ?? data.settings;
  const [base, setBase] = useState(solo ? solo.currency : data.settings.base);
  const [limit, setLimit] = useState(typed(s.limit));
  const [neutral, setNeutral] = useState(typed(s.neutral));
  const [big, setBig] = useState(typed(s.big));
  const [error, setError] = useState("");
  const unit = symbol(base);

  const changeBase = (c: string) => {
    const r = defaultRules(c);
    setBase(c);
    setNeutral(typed(r.neutral));
    setBig(typed(r.big));
    setLimit("");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const [l, n, b] = [limit, neutral, big].map(parseAmount);
    if (base.length < 2) return setError("Indique le code de la devise.");
    if (l === null || n === null || b === null) return setError("Un des montants n'est pas un nombre.");
    if (b > 0 && b <= n) return setError("Le gros win doit être plus grand que la zone jaune.");
    setError("");
    const rules = { limit: l || null, neutral: n, big: b };
    if (solo) update((d) => ({ ...d, portfolios: d.portfolios.map((p) => (p.id === solo.id ? { ...p, ...rules } : p)) }));
    else update((d) => ({ ...d, settings: { ...d.settings, base, ...rules } }));
    toast({ text: "Réglages enregistrés" });
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>{solo ? `Calendrier ${solo.name}` : "Vue « Tout »"}</h2>
      <p>{solo ? "La limite de perte et les couleurs des cases." : "Le total de tous tes portfolios. Chaque portfolio garde ses propres couleurs, réglables avec le crayon en haut de son calendrier."}</p>
      {!solo && <CurrencyField label="Devise du total" value={base} onChange={changeBase} />}
      <Field label={solo ? "Limite de perte par mois" : "Limite de perte par mois, tout compris"} inputMode="decimal" placeholder="Pas de limite" unit={unit} value={limit} onChange={(e) => setLimit(e.target.value)} />
      <Thresholds neutral={neutral} big={big} currency={base} onNeutral={setNeutral} onBig={setBig} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn">Enregistrer</button>
    </form>
  );
}

function RateRow({ code }: { code: string }) {
  const { data, update } = useStore();
  const per = data.settings.perEur[code];
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const n = draft === null ? null : parseAmount(draft);
    if (n) update((d) => ({ ...d, settings: { ...d.settings, perEur: { ...d.settings.perEur, [code]: 1 / n } } }));
    setDraft(null);
  };
  return (
    <Field
      label={`1 ${code} vaut`} inputMode="decimal" unit="€" placeholder="Cours manquant"
      value={draft ?? (per ? typed(Number((1 / per).toPrecision(6))) : "")}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}

function Rates() {
  const { data, refreshRates } = useStore();
  const [busy, setBusy] = useState(false);
  const codes = usedCurrencies(data);
  const at = data.settings.ratesAt;
  const refresh = async () => {
    setBusy(true);
    await refreshRates();
    setBusy(false);
  };
  return (
    <div className="card">
      <h2>Cours des devises</h2>
      {codes.length ? (
        <>
          <p>Ils servent seulement au total. Tous les jours sont convertis au dernier cours, même les anciens.</p>
          {codes.map((c) => <RateRow key={c} code={c} />)}
          <button className="btn ghost" disabled={busy} onClick={refresh}>{busy ? "Mise à jour…" : "Mettre à jour les cours"}</button>
          <p className="hint">
            {at && `Source Coinbase, le ${new Date(at).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}. `}
            Rien de ton compte n'est envoyé. Une devise que Coinbase ne connaît pas se remplit à la main.
          </p>
        </>
      ) : (
        <p>Tout est en euros, il n'y a rien à convertir.</p>
      )}
    </div>
  );
}

type Action = "pass" | "key" | "del";

function Account({ onKey }: { onKey: (k: string) => void }) {
  const { pseudo, toast, logout } = useStore();
  const [open, setOpen] = useState<Action | null>(null);
  const [pw, setPw] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const toggle = (k: Action | null) => {
    setOpen(open === k ? null : k);
    setPw("");
    setNext("");
    setAgain("");
    setError("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (open === "pass" && next !== again) return setError("Les deux mots de passe sont différents.");
    setBusy(true);
    setError("");
    try {
      if (open === "pass") {
        await api.changePassword(pw, next);
        toast({ text: "Mot de passe changé" });
        toggle(null);
      } else if (open === "key") {
        onKey(await api.newKey(pw));
        toggle(null);
      } else {
        await api.remove(pw);
        await logout();
      }
    } catch (err) {
      setError(String(err) === "ERR_SECRET" ? "Mot de passe incorrect." : errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Compte {pseudo}</h2>
      <div className="acts">
        <button aria-expanded={open === "pass"} onClick={() => toggle("pass")}>Changer le mot de passe</button>
        <button aria-expanded={open === "key"} onClick={() => toggle("key")}>Refaire la clé de secours</button>
        <button aria-expanded={open === "del"} className="down" onClick={() => toggle("del")}>Supprimer le compte</button>
      </div>
      {open && (
        <form onSubmit={submit} key={open}>
          {open === "key" && <p>L'ancienne clé ne marchera plus.</p>}
          {open === "del" && <p>Tous tes portfolios seront effacés de ce PC, sans retour possible.</p>}
          <Field label="Mot de passe actuel" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
          {open === "pass" && <Field label="Nouveau mot de passe" type="password" hint="8 caractères minimum" value={next} onChange={(e) => setNext(e.target.value)} required />}
          {open === "pass" && <Field label="Encore une fois" type="password" value={again} onChange={(e) => setAgain(e.target.value)} required />}
          {error && <p className="error" role="alert">{error}</p>}
          <button className={`btn ${open === "del" ? "danger" : ""}`} disabled={busy}>
            {open === "pass" ? "Changer" : open === "key" ? "Créer une nouvelle clé" : "Supprimer pour de bon"}
          </button>
        </form>
      )}
    </div>
  );
}

export function SettingsView() {
  const [key, setKey] = useState<string | null>(null);
  return (
    <main className="board settings">
      <div className="bar"><h1>Réglages</h1></div>
      <div className="cards">
        <AllRules />
        <PrefsCard />
        <Rates />
        <Account onKey={setKey} />
        <UpdateCard />
      </div>
      {key && (
        <div className="over" role="dialog" aria-modal="true">
          <div className="sheet"><RecoveryKey value={key} label="C'est fait" onDone={() => setKey(null)} /></div>
        </div>
      )}
    </main>
  );
}
