import { emitTo, listen } from "@tauri-apps/api/event";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { isoOf } from "../lib/calc";
import type { QuickDone, QuickState } from "../lib/store";
import { Chip, Icon } from "./bits";
import { blank, EntryFields, fromDraft } from "./EntryFields";

/** Mini-fenêtre ouverte au raccourci clavier. La fenêtre principale garde les données et enregistre. */
export function Quick() {
  const [state, setState] = useState<QuickState | null>(null);
  const [pid, setPid] = useState("");
  const [f, setF] = useState(blank);
  const [error, setError] = useState("");
  const [done, setDone] = useState<QuickDone | null>(null);
  const first = useRef<HTMLInputElement>(null);
  const hide = useRef(0);

  useEffect(() => {
    const hello = () => {
      clearTimeout(hide.current);
      setDone(null);
      setError("");
      void emitTo("main", "quick:hello");
      first.current?.focus();
    };
    const offs = [
      listen("quick:shown", hello),
      listen<QuickState>("quick:state", (e) => setState(e.payload)),
      listen<QuickDone>("quick:done", (e) => {
        if (!e.payload.ok) return setError("Pas enregistré. Ouvre Tapis pour voir pourquoi.");
        setF(blank);
        setDone(e.payload);
        hide.current = window.setTimeout(() => void api.hideQuick(), e.payload.alert ? 4000 : 1500);
      }),
    ];
    hello();
    return () => offs.forEach((o) => void o.then((off) => off()));
  }, []);

  useEffect(() => { first.current?.focus(); }, [state?.open, pid, done]);

  const list = state?.portfolios ?? [];
  const p = list.find((x) => x.id === pid) ?? list[0];

  function submit(e: FormEvent) {
    e.preventDefault();
    const entry = fromDraft(f, p.id, isoOf(new Date()));
    if (typeof entry === "string") return setError(entry);
    setError("");
    void emitTo("main", "quick:add", entry);
  }

  return (
    <div className="quick" onKeyDown={(e) => e.key === "Escape" && void api.hideQuick()}>
      <header data-tauri-drag-region>
        <h2 data-tauri-drag-region>Noter aujourd'hui</h2>
        <button className="icon" aria-label="Fermer" onClick={() => api.hideQuick()}><Icon name="close" /></button>
      </header>
      {done ? (
        <div className={`quickdone ${done.big ? "gold" : ""}`}>
          <Icon name="check" size={44} />
          <strong>{done.text}</strong>
          {done.alert && <p>{done.alert}</p>}
        </div>
      ) : !state ? null : !state.open || !p ? (
        <div className="quickdone">
          <p>{state.open ? "Crée d'abord un portfolio." : "Connecte-toi une fois dans Tapis, la saisie rapide marchera ensuite."}</p>
          <button className="btn" onClick={() => api.openMain()}>Ouvrir Tapis</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          {list.length > 1 && (
            <div className="quickp" role="radiogroup" aria-label="Portfolio">
              {list.map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={x.id === p.id} title={x.name} onClick={() => setPid(x.id)}>
                  <Chip kind={x.kind} color={x.color} size={30} />{x.id === p.id && <b>{x.name}</b>}
                </button>
              ))}
            </div>
          )}
          <EntryFields compact f={f} onChange={setF} portfolio={p} platforms={(state.platforms[p.id] ?? []).slice(0, 4)} tags={[]} first={first} />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn">Ajouter</button>
        </form>
      )}
    </div>
  );
}
