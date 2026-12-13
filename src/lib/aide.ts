import { buildView, round, shiftDay, sumMonth } from "./calc";
import { money } from "./format";
import type { Data, Kind } from "./model";

/** Les activités où l'on mise de l'argent sur du hasard. */
export const GAMBLING: Kind[] = ["casino", "bets"];

export interface Help {
  /** Conseils et alertes affichés dans l'appli */
  on: boolean;
  /** Ce que la personne gagne en une heure de travail, net, dans la devise de base */
  hourly: number | null;
}

export const helpOf = (d: Data): Help => d.settings.help ?? { on: true, hourly: null };

export interface Signals {
  /** Au moins un portfolio casino ou paris */
  any: boolean;
  currency: string;
  /** Jours joués sur les 30 derniers, aujourd'hui compris */
  days30: number;
  /** Jours joués d'affilée jusqu'à aujourd'hui (ou hier) */
  streak: number;
  /** Derniers jours joués perdants à la suite */
  lossRun: number;
  /** Sessions notées aujourd'hui, et le net du jour */
  todayCount: number;
  todayNet: number;
  /** Net du mois en cours */
  monthNet: number;
  /** Un portfolio de jeu sans limite de perte */
  noLimit: boolean;
}

/** Ce qui ressort des portfolios casino et paris, convertis dans la devise de base. */
export function signals(data: Data, today: string): Signals {
  const mine = data.portfolios.filter((p) => GAMBLING.includes(p.kind));
  const ids = new Set(mine.map((p) => p.id));
  const view = buildView({ ...data, portfolios: mine, entries: data.entries.filter((e) => ids.has(e.pid)) }, null);
  const { days } = view;
  const played = (d: string) => (days.get(d)?.count ?? 0) > 0;

  let days30 = 0;
  for (let i = 0, d = today; i < 30; i++, d = shiftDay(d, -1)) if (played(d)) days30++;

  let streak = 0;
  let d = played(today) ? today : shiftDay(today, -1);
  while (played(d)) {
    streak++;
    d = shiftDay(d, -1);
  }

  let lossRun = 0;
  for (const k of [...days.keys()].filter((x) => x <= today).sort().reverse()) {
    if (days.get(k)!.net < 0) lossRun++;
    else break;
  }

  const t = days.get(today);
  return {
    any: mine.length > 0,
    currency: view.rules.currency,
    days30,
    streak,
    lossRun,
    todayCount: t?.count ?? 0,
    todayNet: t?.net ?? 0,
    monthNet: sumMonth(days, today.slice(0, 7)).net,
    noLimit: mine.some((p) => !p.limit),
  };
}

/** « 23 h de travail », ou rien si le salaire n'est pas connu. */
export function workTime(amount: number, hourly: number | null): string | null {
  if (!hourly || hourly <= 0 || amount <= 0) return null;
  const h = amount / hourly;
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min de travail`;
  if (h < 35) return `${round(Math.round(h * 2) / 2).toLocaleString("fr-FR")} h de travail`;
  const weeks = Math.round(h / 35);
  return `${weeks} semaine${weeks > 1 ? "s" : ""} de travail`;
}

export interface Advice {
  id: string;
  level: "info" | "warn";
  title: string;
  text: string;
}

/** Ce qu'il vaut la peine de dire maintenant, le plus important d'abord. */
export function advice(s: Signals, help: Help): Advice[] {
  if (!s.any) return [];
  const out: Advice[] = [];
  const lost = Math.max(0, -s.monthNet);
  const time = workTime(lost, help.hourly);
  if (s.todayCount >= 3 && s.todayNet < 0)
    out.push({ id: "chase", level: "warn", title: `${s.todayCount} sessions aujourd'hui, et tu es en perte`, text: "Relancer pour se refaire, c'est comme ça qu'une mauvaise soirée devient un mauvais mois. Arrête pour aujourd'hui." });
  if (s.streak >= 5)
    out.push({ id: "streak", level: "warn", title: `${s.streak} jours de jeu d'affilée`, text: "Jouer tous les jours, c'est le premier signe que le jeu prend trop de place. Prends au moins un jour sans, juste pour voir si c'est facile." });
  else if (s.days30 >= 15)
    out.push({ id: "often", level: "warn", title: `Tu as joué ${s.days30} jours sur les 30 derniers`, text: "C'est un jour sur deux. Choisis à l'avance les soirs où tu joues, et tiens-t'y." });
  if (s.lossRun >= 3)
    out.push({ id: "lossrun", level: "warn", title: `${s.lossRun} jours perdants de suite`, text: "Une série ne s'inverse pas parce qu'elle dure. Le jeu n'a pas de mémoire, la prochaine partie a les mêmes chances que la précédente." });
  if (lost > 0 && time)
    out.push({ id: "time", level: "info", title: `Ce mois-ci, tu as perdu ${time}`, text: `${money(lost, s.currency)}, c'est le temps qu'il t'a fallu pour gagner cet argent.` });
  if (s.noLimit)
    out.push({ id: "limit", level: "info", title: "Pas encore de limite de perte", text: "Décide maintenant, à froid, combien tu acceptes de perdre par mois. Tapis te prévient à 80 %." });
  return out;
}

const AFTER_LOSS = [
  "Cette perte est payée. Elle ne se rattrape pas en rejouant ce soir.",
  "Ferme le site pour aujourd'hui. Demain tu reverras ce chiffre à froid.",
  "Les jetons, c'est ton vrai argent. Compte-le comme celui de tes courses.",
  "Le casino gagne sur la durée, c'est son métier. Plus tu joues longtemps, plus il gagne.",
  "Ne remets pas d'argent sur ton compte de jeu ce soir.",
  "Tu joues pour t'amuser ou pour te refaire ? Si c'est pour te refaire, c'est le moment d'arrêter.",
];

/** Un conseil à donner juste après une perte notée. */
export function afterLoss(loss: number, currency: string, s: Signals, help: Help, seed = Date.now()): { title: string; text: string } {
  const time = workTime(loss, help.hourly);
  const title = time ? `${money(loss, currency)} perdus, soit ${time}` : `${money(loss, currency)} perdus`;
  const first = advice(s, help).find((a) => a.level === "warn");
  return { title, text: first ? `${first.title}. ${first.text}` : AFTER_LOSS[Math.floor(seed / 1000) % AFTER_LOSS.length] };
}
