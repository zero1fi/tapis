import { listen } from "@tauri-apps/api/event";
import { isTauri } from "@tauri-apps/api/core";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, errorText, type NewVersion, type Prefs } from "../lib/api";
import { Logo } from "./bits";

interface Updater {
  found: NewVersion | null;
  /** Pourcentage téléchargé, null tant que rien n'est lancé */
  progress: number | null;
  error: string;
  open: boolean;
  setOpen: (o: boolean) => void;
  /** Vrai s'il y a une nouvelle version. Lève l'erreur si la recherche échoue. */
  check: () => Promise<boolean>;
  install: () => Promise<void>;
}

const Ctx = createContext<Updater | null>(null);
export const useUpdater = () => useContext(Ctx)!;

const SIX_HOURS = 6 * 3600 * 1000;

export function UpdateProvider({ children }: { children: ReactNode }) {
  const [found, setFound] = useState<NewVersion | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const check = useCallback(async () => {
    const v = await api.checkUpdate();
    setFound(v);
    // « Plus tard » vaut pour cette version : on ne rouvre que s'il y en a une autre
    setOpen((o) => (v && v.version !== sessionStorage.getItem("plus-tard") ? true : o && !!v));
    return !!v;
  }, []);

  useEffect(() => {
    const auto = async () => {
      if ((await api.getPrefs()).updates) await check();
    };
    // Hors ligne, on réessaie au prochain passage
    const quiet = () => void auto().catch(() => {});
    const first = setTimeout(quiet, 3000);
    const again = setInterval(quiet, SIX_HOURS);
    return () => { clearTimeout(first); clearInterval(again); };
  }, [check]);

  useEffect(() => {
    if (!isTauri()) return;
    const off = listen<number>("update:progress", (e) => setProgress(e.payload));
    return () => void off.then((f) => f());
  }, []);

  const install = useCallback(async () => {
    setError("");
    setProgress(0);
    try {
      await api.installUpdate();
    } catch (e) {
      setError(errorText(e));
      setProgress(null);
    }
  }, []);

  const value = useMemo(() => ({ found, progress, error, open, setOpen, check, install }), [found, progress, error, open, check, install]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function UpdateSheet() {
  const { found, progress, error, open, setOpen, install } = useUpdater();
  if (!found || !open) return null;
  const later = () => {
    sessionStorage.setItem("plus-tard", found.version);
    setOpen(false);
  };
  const notes = found.notes.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <aside className="update" role="dialog" aria-label="Mise à jour">
      <h2><Logo size={26} /> Tapis {found.version} est sorti</h2>
      {notes.length > 0 && <ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      {progress === null ? (
        <>
          <p>Tapis se ferme, s'installe et se rouvre. Tes comptes ne bougent pas.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            <button className="btn" onClick={install}>{error ? "Réessayer" : "Mettre à jour"}</button>
            <button className="btn ghost" onClick={later}>Plus tard</button>
          </div>
        </>
      ) : (
        <>
          <p role="status">{progress < 100 ? `Téléchargement, ${progress} %` : "Installation, Tapis va se rouvrir"}</p>
          <div className="upbar"><i style={{ width: `${progress}%` }} /></div>
        </>
      )}
    </aside>
  );
}

export function UpdateCard() {
  const { found, setOpen, check } = useUpdater();
  const [p, setP] = useState<Prefs | null>(null);
  const [state, setState] = useState<"" | "busy" | "ok">("");
  const [error, setError] = useState("");
  useEffect(() => { api.getPrefs().then(setP).catch((e) => setError(errorText(e))); }, []);

  const look = async () => {
    setError("");
    setState("busy");
    try {
      const yes = await check();
      if (yes) setOpen(true);
      setState(yes ? "" : "ok");
    } catch (e) {
      setError(errorText(e));
      setState("");
    }
  };
  const toggle = async (updates: boolean) => {
    if (!p) return;
    try {
      await api.setUpdates(updates);
      setP({ ...p, updates });
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <div className="card">
      <h2>Tapis {p?.version}</h2>
      <p>{found ? `La ${found.version} est sortie.` : state === "ok" ? "Tu as la dernière version." : "Les nouvelles versions viennent de GitHub."}</p>
      <label className="check"><input type="checkbox" checked={p?.updates ?? true} onChange={(e) => toggle(e.target.checked)} /> Me prévenir quand une version sort</label>
      <button className="btn ghost" disabled={state === "busy"} onClick={found ? () => setOpen(true) : look}>
        {found ? "Voir la mise à jour" : state === "busy" ? "Recherche…" : "Chercher une mise à jour"}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
