import { isTauri } from "@tauri-apps/api/core";
import { emitTo, listen } from "@tauri-apps/api/event";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, errorText, fetchRates } from "./api";
import { afterLoss, GAMBLING, helpOf, signals } from "./aide";
import { consequences, isoOf, rate, round, suggestions } from "./calc";
import { CURRENCIES, money } from "./format";
import { KINDS, type Data, type Entry, type Portfolio } from "./model";
import { Party } from "../ui/Party";
import { Tip } from "../ui/Aide";

export interface Toast {
  id: number;
  text: string;
  tone?: "bad" | "warn";
  action?: { label: string; run: () => void };
}

/** Ce que la mini-fenêtre reçoit : de quoi remplir le formulaire, pas l'historique. */
export interface QuickState {
  open: boolean;
  portfolios: Portfolio[];
  platforms: Record<string, string[]>;
}

export interface QuickDone {
  ok: boolean;
  text: string;
  alert: string | null;
  big: boolean;
}

interface Store {
  saveEntry: (e: Entry, editing?: boolean) => Promise<QuickDone>;
  pseudo: string;
  data: Data;
  /** Se résout à false si l'écriture a échoué. */
  update: (fn: (d: Data) => Data) => Promise<boolean>;
  toast: (t: Omit<Toast, "id">) => void;
  refreshRates: (quiet?: boolean) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

const TWELVE_HOURS = 12 * 3600 * 1000;

/** Codes des devises utilisées quelque part, hors EUR qui sert de pivot. */
export function usedCurrencies(d: Data): string[] {
  return [...new Set([d.settings.base, ...d.portfolios.map((p) => p.currency)])].filter((c) => c !== "EUR");
}

interface Props {
  pseudo: string;
  initial: Data;
  onLogout: () => void;
  children: ReactNode;
}

export function StoreProvider({ pseudo, initial, onLogout, children }: Props) {
  const [data, setData] = useState(initial);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const live = useRef(initial);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [party, setParty] = useState<{ id: number; text: string } | null>(null);
  const [tip, setTip] = useState<{ id: number; title: string; text: string } | null>(null);

  const drop = useCallback((id: number) => setToasts((l) => l.filter((t) => t.id !== id)), []);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((l) => [...l.slice(-2), { ...t, id }]);
    setTimeout(() => drop(id), t.action || t.tone ? 7000 : 3500);
  }, [drop]);

  const update = useCallback((fn: (d: Data) => Data) => {
    live.current = fn(live.current);
    setData(live.current);
    const raw = JSON.stringify(live.current);
    // Une écriture à la fois, dans l'ordre
    const done = queue.current
      .then(() => api.save(raw))
      .then(() => true)
      .catch((e) => {
        toast({ text: `Pas enregistré. ${errorText(e)}`, tone: "bad" });
        return false;
      });
    queue.current = done;
    return done;
  }, [toast]);

  const saveEntry = useCallback(async (entry: Entry, editing = false): Promise<QuickDone> => {
    const change = (d: Data): Data => ({ ...d, entries: editing ? d.entries.map((x) => (x.id === entry.id ? entry : x)) : [...d.entries, entry] });
    const p = live.current.portfolios.find((x) => x.id === entry.pid)!;
    const { alert, big } = consequences(live.current, change(live.current), entry.pid, entry.date);
    const text = `${money(round(entry.won - entry.lost), p.currency, true)} noté`;
    const ok = await update(change);
    if (!ok) return { ok, text, alert, big: !!big };
    if (entry.date === isoOf(new Date())) void api.markNoted(entry.date).catch(() => {});
    const net = round(entry.won - entry.lost);
    const help = helpOf(live.current);
    if (alert) toast({ text: alert, tone: "warn" });
    else if (big) setParty({ id: Date.now(), text: money(big.net, p.currency, true) });
    else toast({ text: editing ? "Entrée modifiée" : text });
    // Après une perte au casino ou aux paris : un conseil, pas une leçon
    if (net < 0 && !editing && help.on && GAMBLING.includes(p.kind)) {
      const { base, perEur } = live.current.settings;
      const r = rate(p.currency, base, perEur);
      const sig = signals(live.current, isoOf(new Date()));
      const loss = r === null ? -net : -net * r;
      setTip({ id: Date.now(), ...afterLoss(loss, r === null ? p.currency : base, sig, r === null ? { ...help, hourly: null } : help) });
    }
    return { ok, text, alert, big: !!big };
  }, [toast, update]);

  // La mini-fenêtre passe par ici : une seule fenêtre écrit dans le coffre
  useEffect(() => {
    if (!isTauri()) return;
    const send = () => {
      const { portfolios, entries } = live.current;
      const platforms = Object.fromEntries(portfolios.map((p) => [p.id, suggestions(entries, p.id, "platform", KINDS[p.kind].platforms)]));
      void emitTo("quick", "quick:state", { open: true, portfolios, platforms } satisfies QuickState);
    };
    const offs = [
      listen("quick:hello", send),
      listen<Entry>("quick:add", async (e) => void emitTo("quick", "quick:done", await saveEntry(e.payload))),
    ];
    return () => offs.forEach((o) => void o.then((off) => off()));
  }, [saveEntry]);

  const refreshRates = useCallback(async (quiet = false) => {
    try {
      const all = await fetchRates();
      const keep = new Set([...CURRENCIES, ...usedCurrencies(live.current)]);
      const fresh = Object.fromEntries(Object.entries(all).filter(([k]) => keep.has(k)));
      void update((d) => ({ ...d, settings: { ...d.settings, perEur: { ...d.settings.perEur, ...fresh }, ratesAt: Date.now() } }));
      if (!quiet) toast({ text: "Cours mis à jour" });
    } catch {
      if (!quiet) toast({ text: "Cours indisponibles. Vérifie ta connexion.", tone: "bad" });
    }
  }, [toast, update]);

  const currencies = usedCurrencies(data).join();
  useEffect(() => {
    const { perEur, ratesAt } = live.current.settings;
    const used = usedCurrencies(live.current);
    const stale = Date.now() - (ratesAt ?? 0) > TWELVE_HOURS;
    if (used.length && (stale || used.some((c) => !perEur[c]))) void refreshRates(true);
  }, [currencies, refreshRates]);

  const logout = useCallback(async () => {
    await queue.current;
    await api.logout();
    onLogout();
  }, [onLogout]);

  const value = useMemo(() => ({ pseudo, data, update, saveEntry, toast, refreshRates, logout }), [pseudo, data, update, saveEntry, toast, refreshRates, logout]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {party && <Party key={party.id} text={party.text} onDone={() => setParty(null)} />}
      {tip && <Tip key={tip.id} title={tip.title} text={tip.text} onDone={() => setTip(null)} />}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone ?? ""}`}>
            <span>{t.text}</span>
            {t.action && <button onClick={() => { t.action!.run(); drop(t.id); }}>{t.action.label}</button>}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
