import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, errorText, type Opened } from "../lib/api";
import { emptyData } from "../lib/model";
import { Field, Icon } from "./bits";

type Mode = "login" | "create" | "recover";

const TITLE: Record<Mode, string> = { login: "Reprendre le suivi", create: "Créer ton compte", recover: "Nouveau mot de passe" };
const ACTION: Record<Mode, string> = { login: "Se connecter", create: "Créer le compte", recover: "Changer le mot de passe" };

/** Motif décoratif : g gain, l perte, f neutre, b gros win */
const MAT = "..l.g..gl..f.g.lg..b.l.g.l..gf.gl.";

function Mat() {
  return (
    <div className="mat" aria-hidden="true">
      <div>
        {[...MAT].map((t, i) => (
          <span key={i} className={`m-${t === "." ? "n" : t}`} style={{ animationDelay: `${300 + ((i * 7) % 35) * 55}ms` }}>{(i % 31) + 1}</span>
        ))}
      </div>
    </div>
  );
}

export function RecoveryKey({ value, onDone, label }: { value: string; onDone: () => void; label: string }) {
  const [ok, setOk] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  };
  return (
    <div className="reckey">
      <h1>Ta clé de secours</h1>
      <p>C'est le seul moyen de rentrer si tu oublies ton mot de passe. Garde-la ailleurs que sur ce PC : elle ne sera plus affichée.</p>
      <output>{value.split("-").map((g, i) => <span key={i}>{g}</span>)}</output>
      <button type="button" className="btn ghost" onClick={copy}><Icon name={copied ? "check" : "copy"} /> {copied ? "Copiée" : "Copier la clé"}</button>
      <label className="check"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> Je l'ai mise de côté</label>
      <button type="button" className="btn" disabled={!ok} onClick={onDone}>{label}</button>
    </div>
  );
}

export function Auth({ onOpen }: { onOpen: (o: Opened) => void }) {
  const [accounts, setAccounts] = useState<string[] | null>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [pseudo, setPseudo] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    api.accounts()
      .then((l) => {
        setAccounts(l);
        setMode(l.length ? "login" : "create");
        if (l.length) setPseudo(l[0]);
      })
      .catch((e) => {
        setAccounts([]);
        setError(errorText(e));
      });
  }, []);

  const go = (m: Mode) => {
    setMode(m);
    setPassword("");
    setAgain("");
    setKey("");
    setError("");
    setPseudo(m === "create" ? "" : pseudo && accounts?.includes(pseudo) ? pseudo : accounts?.[0] ?? "");
  };

  const fail = (text: string) => {
    setError(text);
    const shake = ["0", "-7px", "6px", "-3px", "0"].map((translate) => ({ translate }));
    form.current?.animate(shake, { duration: 280, easing: "ease-out" });
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (mode !== "login" && password !== again) return fail("Les deux mots de passe sont différents.");
    setBusy(true);
    setError("");
    try {
      const o =
        mode === "login" ? await api.login(pseudo, password)
        : mode === "create" ? await api.create(pseudo, password, JSON.stringify(emptyData()))
        : await api.recover(pseudo, key, password);
      if (o.recovery) setOpened(o);
      else onOpen(o);
    } catch (err) {
      if (String(err) !== "ERR_SECRET") fail(errorText(err));
      else fail(mode === "login" ? "Mot de passe incorrect." : "Cette clé de secours ne correspond pas.");
    } finally {
      setBusy(false);
    }
  }

  if (!accounts) return <main className="auth"><Mat /></main>;

  return (
    <main className="auth">
      <Mat />
      <section className="authpane">
        {opened ? (
          <RecoveryKey value={opened.recovery!} label="Ouvrir mon tapis" onDone={() => onOpen(opened)} />
        ) : (
          <form ref={form} onSubmit={submit} key={mode}>
            <h1>{TITLE[mode]}</h1>
            {mode === "create" && <p>Tout reste sur ce PC, dans un fichier chiffré avec ton mot de passe.</p>}
            {mode !== "create" && accounts.length > 1 ? (
              <div className="field">
                <label htmlFor="who">Compte</label>
                <div className="box">
                  <select id="who" value={pseudo} onChange={(e) => setPseudo(e.target.value)}>{accounts.map((a) => <option key={a}>{a}</option>)}</select>
                </div>
              </div>
            ) : (
              <Field label="Pseudo" value={pseudo} onChange={(e) => setPseudo(e.target.value)} readOnly={mode !== "create"} autoFocus={mode === "create"} maxLength={24} required />
            )}
            {mode === "recover" && (
              <Field label="Clé de secours" className="mono" value={key} onChange={(e) => setKey(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" autoFocus required />
            )}
            <Field
              label={mode === "recover" ? "Nouveau mot de passe" : "Mot de passe"} type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} autoFocus={mode === "login"} hint={mode !== "login" && "8 caractères minimum"} required
            />
            {mode !== "login" && <Field label="Encore une fois" type="password" value={again} onChange={(e) => setAgain(e.target.value)} required />}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? "Un instant…" : ACTION[mode]}</button>
            <div className="links">
              {mode === "login" && <button type="button" onClick={() => go("recover")}>Mot de passe oublié</button>}
              {mode === "login" && <button type="button" onClick={() => go("create")}>Créer un autre compte</button>}
              {mode !== "login" && accounts.length > 0 && <button type="button" onClick={() => go("login")}>Revenir à la connexion</button>}
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
