import type { Data, Entry, Portfolio, Rules } from "./model";

/** Efface les restes de calcul flottant (0.1 + 0.2) sans perdre les décimales du SOL. */
export const round = (n: number) => Math.round(n * 1e9) / 1e9 || 0;

export const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const isoOf = (d: Date) => iso(d.getFullYear(), d.getMonth(), d.getDate());
export const monthKey = (y: number, m: number) => `${y}-${pad(m + 1)}`;

export function shiftMonth(key: string, by: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return monthKey(d.getFullYear(), d.getMonth());
}

export function shiftDay(date: string, by: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return isoOf(new Date(y, m - 1, d + by));
}

export interface Sum {
  won: number;
  lost: number;
  staked: number;
  net: number;
  count: number;
}

export const zero = (): Sum => ({ won: 0, lost: 0, staked: 0, net: 0, count: 0 });

export function add(a: Sum, won: number, lost: number, staked: number, count = 1): Sum {
  return {
    won: round(a.won + won),
    lost: round(a.lost + lost),
    staked: round(a.staked + staked),
    net: round(a.net + won - lost),
    count: a.count + count,
  };
}

/** Taux pour passer d'une devise à l'autre, null s'il manque un cours. */
export function rate(from: string, to: string, perEur: Record<string, number>): number | null {
  if (from === to) return 1;
  const a = from === "EUR" ? 1 : perEur[from];
  const b = to === "EUR" ? 1 : perEur[to];
  return a > 0 && b > 0 ? b / a : null;
}

export interface View {
  rules: Rules;
  days: Map<string, Sum>;
  entries: Entry[];
  /** Taux de chaque portfolio vers la devise de la vue */
  rates: Map<string, number>;
  /** Portfolios laissés de côté faute de cours */
  missing: Portfolio[];
}

/** Regroupe les entrées par jour pour un portfolio, ou pour tous (pid null) dans la devise de base. */
export function buildView(data: Data, pid: string | null): View {
  const own = data.portfolios.find((p) => p.id === pid);
  const rules: Rules = own ?? { ...data.settings, currency: data.settings.base };
  const rates = new Map<string, number>();
  const missing: Portfolio[] = [];
  for (const p of own ? [own] : data.portfolios) {
    const r = rate(p.currency, rules.currency, data.settings.perEur);
    if (r === null) missing.push(p);
    else rates.set(p.id, r);
  }
  const days = new Map<string, Sum>();
  const entries: Entry[] = [];
  for (const e of data.entries) {
    const r = rates.get(e.pid);
    if (r === undefined) continue;
    entries.push(e);
    days.set(e.date, add(days.get(e.date) ?? zero(), e.won * r, e.lost * r, e.staked * r));
  }
  return { rules, days, entries, rates, missing };
}

export type Tone = "none" | "loss" | "flat" | "gain" | "big";

export function tone(s: Sum | undefined, r: Rules): Tone {
  if (!s || !s.count) return "none";
  if (r.big > 0 && s.net >= r.big) return "big";
  if (Math.abs(s.net) <= r.neutral) return "flat";
  return s.net > 0 ? "gain" : "loss";
}

export function sumDays(days: Map<string, Sum>, keep: (date: string) => boolean): Sum {
  let t = zero();
  for (const [d, s] of days) if (keep(d)) t = add(t, s.won, s.lost, s.staked, s.count);
  return t;
}

export const sumMonth = (days: Map<string, Sum>, key: string) => sumDays(days, (d) => d.startsWith(key));

export interface MonthStats {
  up: number;
  down: number;
  upSum: number;
  downSum: number;
  best: [string, Sum] | null;
  worst: [string, Sum] | null;
}

export function dayStats(days: Map<string, Sum>, prefix: string): MonthStats {
  const r: MonthStats = { up: 0, down: 0, upSum: 0, downSum: 0, best: null, worst: null };
  for (const [d, s] of days) {
    if (!d.startsWith(prefix)) continue;
    if (s.net > 0) {
      r.up++;
      r.upSum = round(r.upSum + s.net);
      if (!r.best || s.net > r.best[1].net) r.best = [d, s];
    } else if (s.net < 0) {
      r.down++;
      r.downSum = round(r.downSum - s.net);
      if (!r.worst || s.net < r.worst[1].net) r.worst = [d, s];
    }
  }
  return r;
}

/** Plus longue suite de jours joués gagnants. Les jours sans entrée ne cassent pas la série. */
export function bestStreak(days: Map<string, Sum>): number {
  let best = 0;
  let run = 0;
  for (const d of [...days.keys()].sort()) {
    run = days.get(d)!.net > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Semaines du lundi au dimanche, null pour les cases hors du mois. */
export function weeks(key: string): (string | null)[][] {
  const [y, m] = key.split("-").map(Number);
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const n = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= n; d++) cells.push(iso(y, m - 1, d));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

export interface Point {
  date: string;
  net: number;
  total: number;
}

/** Net cumulé jour par jour, de from à to inclus. */
export function cumulative(days: Map<string, Sum>, from: string, to: string): Point[] {
  const out: Point[] = [];
  let total = 0;
  for (let d = from; d <= to; d = shiftDay(d, 1)) {
    const net = days.get(d)?.net ?? 0;
    total = round(total + net);
    out.push({ date: d, net, total });
  }
  return out;
}

/** Part de la limite mensuelle déjà perdue, null sans limite. */
export function limitUse(net: number, limit: number | null): { lost: number; part: number } | null {
  if (!limit || limit <= 0) return null;
  const lost = Math.max(0, -net);
  return { lost, part: lost / limit };
}

/** Accepte « 1 250,50 », « 1250.5 » et « 1.250,50 ». Vide = 0, illisible ou négatif = null. */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[\s\u00a0\u202f]/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n < 1e12 ? round(n) : null;
}

export interface Bankroll {
  /** Argent mis : capital de départ, plus les versements pour l'épargne */
  invested: number;
  net: number;
  balance: number;
  /** Net rapporté à l'argent mis, en % */
  pct: number;
  /** Plus forte baisse depuis un sommet : montant et % du sommet */
  dip: number;
  dipPct: number;
}

/** Solde d'un portfolio, ou de tous ceux qui ont un capital (pid null). Null si aucun n'en a. */
export function bankroll(data: Data, pid: string | null): Bankroll | null {
  const list = data.portfolios.filter((p) => (pid === null || p.id === pid) && p.capital);
  const to = pid === null ? data.settings.base : list[0]?.currency;
  const steps = new Map<string, { put: number; net: number }>();
  const rates = new Map<string, { r: number; savings: boolean }>();
  let invested = 0;
  for (const p of list) {
    const r = rate(p.currency, to, data.settings.perEur);
    if (r === null) continue;
    rates.set(p.id, { r, savings: p.kind === "savings" });
    invested += p.capital! * r;
  }
  if (!rates.size) return null;
  for (const e of data.entries) {
    const k = rates.get(e.pid);
    if (!k) continue;
    const s = steps.get(e.date) ?? { put: 0, net: 0 };
    s.put += k.savings ? e.staked * k.r : 0;
    s.net += (e.won - e.lost) * k.r;
    steps.set(e.date, s);
  }
  let net = 0;
  let top = 0;
  let dip = 0;
  let dipPct = 0;
  for (const d of [...steps.keys()].sort()) {
    const s = steps.get(d)!;
    invested += s.put;
    net += s.net;
    top = Math.max(top, net);
    dip = Math.max(dip, top - net);
    dipPct = Math.max(dipPct, ((top - net) / (invested + top)) * 100);
  }
  return { invested: round(invested), net: round(net), balance: round(invested + net), pct: (net / invested) * 100, dip: round(dip), dipPct };
}

export interface Slice {
  name: string;
  net: number;
  count: number;
}

/** Net par plateforme ou par étiquette. Une entrée avec deux étiquettes compte dans les deux. */
export function breakdown(view: View, by: "platform" | "tags", from: string, to: string): Slice[] {
  const out = new Map<string, Slice>();
  for (const e of view.entries) {
    if (e.date < from || e.date > to) continue;
    for (const name of by === "platform" ? [e.platform ?? ""] : e.tags ?? []) {
      if (!name) continue;
      const s = out.get(name) ?? { name, net: 0, count: 0 };
      s.net = round(s.net + (e.won - e.lost) * view.rates.get(e.pid)!);
      s.count++;
      out.set(name, s);
    }
  }
  return [...out.values()].sort((a, b) => b.net - a.net);
}

/** « slots, Live,slots » donne ["slots", "Live"]. */
export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  return raw.split(",").map((t) => t.trim().slice(0, 24)).filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())).slice(0, 6);
}

/** Valeurs déjà utilisées dans ce portfolio, les plus récentes d'abord, puis des idées. */
export function suggestions(entries: Entry[], pid: string, by: "platform" | "tags", ideas: string[] = []): string[] {
  const out = new Map<string, string>();
  for (const e of entries.filter((x) => x.pid === pid).sort((a, b) => (a.date < b.date ? 1 : -1))) {
    for (const v of by === "platform" ? [e.platform ?? ""] : e.tags ?? []) if (v && !out.has(v.toLowerCase())) out.set(v.toLowerCase(), v);
  }
  for (const v of ideas) if (!out.has(v.toLowerCase())) out.set(v.toLowerCase(), v);
  return [...out.values()].slice(0, 6);
}

/** Ce qu'une modification déclenche : une limite franchie, ou un jour qui devient un gros win. */
export function consequences(before: Data, after: Data, pid: string, date: string): { alert: string | null; big: Sum | null } {
  const month = date.slice(0, 7);
  let alert: string | null = null;
  for (const id of [pid, null]) {
    const part = (d: Data) => {
      const v = buildView(d, id);
      return limitUse(sumMonth(v.days, month).net, v.rules.limit)?.part ?? 0;
    };
    const a = part(before);
    const b = part(after);
    const name = id ? after.portfolios.find((p) => p.id === id)!.name : "Tout";
    if (a < 1 && b >= 1) alert ??= `${name} : limite de perte du mois atteinte.`;
    else if (a < 0.8 && b >= 0.8) alert ??= `${name} : ${Math.floor(b * 100)} % de ta limite du mois est perdue.`;
  }
  const was = buildView(before, pid).days.get(date);
  const v = buildView(after, pid);
  const is = v.days.get(date);
  const big = tone(is, v.rules) === "big" && tone(was, v.rules) !== "big" ? is! : null;
  return { alert, big };
}
