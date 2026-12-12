const SYMBOL: Record<string, string> = { EUR: "€", USD: "$", GBP: "£" };
const CRYPTO_DIGITS: Record<string, number> = { SOL: 4, ETH: 6, BTC: 8 };

export const CURRENCIES = ["EUR", "USD", "SOL", "GBP", "CHF", "CAD", "BTC", "ETH", "USDC"];

export const symbol = (c: string) => SYMBOL[c] ?? c;

/** L'espace fine des milliers disparaît presque dans la police des gros chiffres. */
const nf = (o: Intl.NumberFormatOptions, v: number) => new Intl.NumberFormat("fr-FR", o).format(v).replace(/\u202f/g, "\u00a0");

/** Centimes pour les monnaies classiques, plus de décimales pour les cryptos et les petits montants. */
function digits(n: number, c: string): [number, number] {
  const max = CRYPTO_DIGITS[c];
  if (max) return [Math.abs(n) >= 1 ? 2 : 0, Math.abs(n) >= 1000 ? 2 : max];
  if (n !== 0 && Math.abs(n) < 0.01) return [2, 6];
  return [2, 2];
}

export function money(n: number, c: string, sign = false): string {
  const [minimumFractionDigits, maximumFractionDigits] = digits(n, c);
  const txt = nf({ minimumFractionDigits, maximumFractionDigits }, Math.abs(n));
  const s = n < 0 ? "−" : sign && n > 0 ? "+" : "";
  return `${s}${txt}\u00a0${symbol(c)}`;
}

/** Version courte. tight, pour les cases du calendrier : pas de centimes dès 100, pas de code de devise long. */
export function short(n: number, c: string, tight = false): string {
  const a = Math.abs(n);
  const s = n < 0 ? "−" : n > 0 ? "+" : "";
  const f = (v: number, d: number) => nf({ maximumFractionDigits: d }, v);
  let txt: string;
  if (a >= 1e6) txt = f(a / 1e6, 2) + "\u00a0M";
  else if (a >= 1e4) txt = f(a / 1e3, 1) + "\u00a0k";
  else if (a >= (tight ? 100 : 1000)) txt = f(a, 0);
  else if (CRYPTO_DIGITS[c] || (a < 0.01 && a > 0)) txt = nf({ maximumSignificantDigits: 3 }, a);
  else txt = nf({ minimumFractionDigits: Number.isInteger(a) ? 0 : 2, maximumFractionDigits: 2 }, a);
  return tight && symbol(c).length > 1 ? s + txt : `${s}${txt}\u00a0${symbol(c)}`;
}

export const percent = (n: number) => `${n < 0 ? "−" : n > 0 ? "+" : ""}${nf({ maximumFractionDigits: Math.abs(n) < 100 ? 1 : 0 }, Math.abs(n))}\u00a0%`;

const local = (d: string) => new Date(d.length === 7 ? `${d}-01T12:00` : `${d}T12:00`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const monthName = (key: string) => cap(new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(local(key)));
export const monthShort = (key: string) => new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(local(key));
export const dayName = (d: string) => cap(new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(local(d)));
export const dayShort = (d: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(local(d));

/** Nombre tel qu'on le taperait dans un champ, vide si null. Jamais de notation 1e-7. */
export const typed = (n: number | null) =>
  n === null ? "" : n.toLocaleString("fr-FR", { useGrouping: false, maximumFractionDigits: 12 });
