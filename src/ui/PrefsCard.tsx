import { useEffect, useState, type KeyboardEvent } from "react";
import { api, errorText, type Prefs } from "../lib/api";
import { useStore } from "../lib/store";
import { Field } from "./bits";

/** Nom de la touche d'après son code Windows : suit le clavier AZERTY, même avec Ctrl+Alt. */
function keyName(code: number): string | null {
  if ((code >= 65 && code <= 90) || (code >= 48 && code <= 57)) return String.fromCharCode(code);
  if (code >= 112 && code <= 123) return `F${code - 111}`;
  return code === 32 ? "Space" : null;
}

export function PrefsCard() {
  const { toast } = useStore();
  const [p, setP] = useState<Prefs | null>(null);
  const [rec, setRec] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { api.getPrefs().then(setP).catch((e) => setError(errorText(e))); }, []);

  if (!p) return <div className="card"><h2>Saisie rapide et rappel</h2>{error && <p className="error">{error}</p>}</div>;

  const save = async (next: Prefs) => {
    setError("");
    try {
      await api.setPrefs(next);
      setP(next);
      toast({ text: "Réglage enregistré" });
    } catch (e) {
      setError(errorText(e));
    }
  };

  const record = (e: KeyboardEvent) => {
    if (!rec || e.key === "Tab") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") return setRec(false);
    const key = keyName(e.keyCode);
    if (!key) return;
    if (!e.ctrlKey && !e.altKey) return setError("Ajoute Ctrl ou Alt à la touche.");
    setRec(false);
    void save({ ...p, shortcut: [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", key].filter(Boolean).join("+") });
  };

  return (
    <div className="card">
      <h2>Saisie rapide et rappel</h2>
      <div className="field">
        <span className="lbl">Raccourci pour noter depuis n'importe où</span>
        <div className="shortcut">
          <button type="button" className="btn ghost" aria-pressed={rec} onKeyDown={record} onBlur={() => setRec(false)} onClick={() => { setRec(true); setError(""); }}>
            {rec ? "Appuie sur les touches…" : p.shortcut || "Choisir un raccourci"}
          </button>
          {p.shortcut && !rec && <button type="button" className="txt" onClick={() => save({ ...p, shortcut: "" })}>Retirer</button>}
        </div>
      </div>
      <label className="check"><input type="checkbox" checked={!!p.reminder} onChange={(e) => save({ ...p, reminder: e.target.checked ? "21:00" : "" })} /> Me rappeler si je n'ai rien noté</label>
      {p.reminder && <Field label="Heure du rappel" type="time" key={p.reminder} defaultValue={p.reminder} onBlur={(e) => e.target.value && e.target.value !== p.reminder && save({ ...p, reminder: e.target.value })} />}
      <label className="check"><input type="checkbox" checked={p.tray} onChange={(e) => save({ ...p, tray: e.target.checked })} /> Garder Tapis près de l'horloge quand je ferme</label>
      <label className="check"><input type="checkbox" checked={p.autostart} onChange={(e) => save({ ...p, autostart: e.target.checked })} /> Lancer Tapis avec Windows</label>
      {!p.tray && (p.reminder || p.shortcut) && <p className="hint">Si tu fermes Tapis pour de bon, le raccourci et le rappel ne marchent plus.</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
