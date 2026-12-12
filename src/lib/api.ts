import { invoke, isTauri } from "@tauri-apps/api/core";

export interface Opened {
  pseudo: string;
  data: string;
  recovery: string | null;
}

export interface Prefs {
  tray: boolean;
  shortcut: string;
  reminder: string;
  autostart: boolean;
  updates: boolean;
  version: string;
}

export interface NewVersion {
  version: string;
  /** Une nouveauté par ligne */
  notes: string;
}

/** Dans un navigateur (npm run web), un faux coffre en mémoire permet de travailler l'interface. */
const fake = import.meta.env.DEV && !isTauri() ? (await import("./fake")).fake : null;

const call = <T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> => (fake ? fake<T>(cmd, args) : invoke<T>(cmd, args));

export const api = {
  accounts: () => call<string[]>("accounts"),
  create: (pseudo: string, password: string, data: string) => call<Opened>("create_account", { pseudo, password, data }),
  login: (pseudo: string, password: string) => call<Opened>("login", { pseudo, password }),
  recover: (pseudo: string, key: string, password: string) => call<Opened>("recover", { pseudo, key, password }),
  save: (data: string) => call<void>("save", { data }),
  changePassword: (old: string, password: string) => call<void>("change_password", { old, password }),
  newKey: (password: string) => call<string>("new_recovery_key", { password }),
  remove: (password: string) => call<void>("delete_account", { password }),
  logout: () => call<void>("logout"),
  getPrefs: () => call<Prefs>("get_prefs"),
  setPrefs: (p: Prefs) => call<void>("set_prefs", { ...p }),
  setUpdates: (on: boolean) => call<void>("set_updates", { on }),
  checkUpdate: () => call<NewVersion | null>("check_update"),
  installUpdate: () => call<void>("install_update"),
  markNoted: (date: string) => call<void>("mark_noted", { date }),
  saveImage: (name: string, png: string) => call<boolean>("save_image", { name, png }),
  openMain: () => call<void>("open_main"),
  hideQuick: () => call<void>("hide_quick"),
};

const ERRORS: Record<string, string> = {
  ERR_SECRET: "Ça ne correspond pas. Vérifie et réessaie.",
  ERR_EXISTS: "Ce pseudo existe déjà sur ce PC.",
  ERR_PSEUDO: "Le pseudo doit faire entre 2 et 24 caractères.",
  ERR_WEAK: "Le mot de passe doit faire au moins 8 caractères.",
  ERR_NOT_FOUND: "Aucun compte à ce nom sur ce PC.",
  ERR_CORRUPT: "Le fichier du compte est abîmé et sa copie aussi.",
  ERR_WRITE: "Impossible d'écrire sur le disque. Vérifie l'espace libre.",
  ERR_SHORTCUT: "Ce raccourci est déjà pris par une autre appli.",
  ERR_TIME: "L'heure du rappel n'est pas valable.",
  ERR_AUTOSTART: "Windows a refusé le lancement au démarrage.",
  ERR_UPDATE: "La mise à jour n'a pas marché. Vérifie ta connexion et réessaie.",
  ERR_LOCKED: "Ta session est fermée. Reconnecte-toi.",
};

export function errorText(e: unknown): string {
  const code = String(e).split(" ")[0];
  return ERRORS[code] ?? `Erreur inattendue : ${String(e)}`;
}

/** Cours publics Coinbase. Seule la demande part, aucune donnée du compte. */
export async function fetchRates(): Promise<Record<string, number>> {
  const r = await fetch("https://api.coinbase.com/v2/exchange-rates?currency=EUR", { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = (await r.json()) as { data: { rates: Record<string, string> } };
  return Object.fromEntries(Object.entries(j.data.rates).map(([k, v]) => [k, Number(v)]).filter(([, v]) => Number(v) > 0));
}
