export type Kind = "casino" | "bets" | "trading" | "savings" | "custom";

export interface Portfolio {
  id: string;
  name: string;
  kind: Kind;
  currency: string;
  color: string;
  /** Un jour entre -neutral et +neutral est jaune. */
  neutral: number;
  /** À partir de ce net, le jour est un gros win. */
  big: number;
  /** Perte nette maximale par mois, null si pas de limite. */
  limit: number | null;
  /** Argent mis au départ, pour suivre le solde. Absent ou null : pas de suivi. */
  capital?: number | null;
}

export interface Entry {
  id: string;
  pid: string;
  /** AAAA-MM-JJ, heure locale */
  date: string;
  won: number;
  lost: number;
  staked: number;
  note: string;
  platform?: string;
  tags?: string[];
}

export interface Settings {
  /** Devise de la vue « Tout » */
  base: string;
  neutral: number;
  big: number;
  limit: number | null;
  /** Combien d'unités de chaque devise pour 1 EUR */
  perEur: Record<string, number>;
  ratesAt: number | null;
  /** Conseils de jeu. Absent dans les coffres d'avant la 0.4 */
  help?: { on: boolean; hourly: number | null };
}

export interface Data {
  version: 1;
  portfolios: Portfolio[];
  entries: Entry[];
  settings: Settings;
}

/** Réglages communs à un portfolio et à la vue « Tout ». */
export interface Rules {
  currency: string;
  neutral: number;
  big: number;
  limit: number | null;
}

export const KINDS: Record<Kind, { title: string; hint: string; name: string; won: string; lost: string; staked: string; color: string; platforms: string[] }> = {
  casino: { title: "Gains et pertes du casino", hint: "Machines, tables, jeux en ligne", name: "Casino", won: "Gagné", lost: "Perdu", staked: "Misé", color: "#a78bfa", platforms: ["Stake", "Duel", "Casino en salle"] },
  bets: { title: "Paris sportifs", hint: "Simples, combinés, live", name: "Paris sportifs", won: "Gagné", lost: "Perdu", staked: "Misé", color: "#5aa9ff", platforms: ["Winamax", "Betclic", "Stake"] },
  trading: { title: "Trading crypto et memecoins", hint: "Profits et pertes réalisés chaque jour", name: "Memecoins", won: "Gagné", lost: "Perdu", staked: "Investi", color: "#2fc4d6", platforms: ["Axiom", "Phantom", "Photon"] },
  savings: { title: "Argent que j'économise", hint: "Ce que tu mets de côté et ce que ça rapporte", name: "Épargne", won: "Gagné", lost: "Perdu", staked: "Mis de côté", color: "#f28fc0", platforms: ["Livret A", "PEA", "Compte courant"] },
  custom: { title: "Autre chose", hint: "Tu choisis le nom", name: "", won: "Gagné", lost: "Perdu", staked: "Misé", color: "#f29a5c", platforms: [] },
};

export const COLORS = ["#a78bfa", "#5aa9ff", "#2fc4d6", "#f28fc0", "#f29a5c", "#c3ccc7"];

/** Seuils de départ, à peu près équivalents dans chaque devise. */
export function defaultRules(currency: string): { neutral: number; big: number } {
  if (currency === "SOL") return { neutral: 0.02, big: 1 };
  if (currency === "ETH") return { neutral: 0.001, big: 0.05 };
  if (currency === "BTC") return { neutral: 0.00002, big: 0.001 };
  return { neutral: 2, big: 100 };
}

export function emptyData(): Data {
  return {
    version: 1,
    portfolios: [],
    entries: [],
    settings: { base: "EUR", ...defaultRules("EUR"), limit: null, perEur: {}, ratesAt: null },
  };
}

export const uid = () => crypto.randomUUID();
