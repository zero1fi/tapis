import { describe, expect, it } from "vitest";
import { bankroll, breakdown, consequences, parseTags, suggestions, bestStreak, buildView, cumulative, dayStats, limitUse, parseAmount, rate, shiftDay, shiftMonth, sumMonth, tone, weeks } from "./calc";
import { emptyData, type Data, type Portfolio } from "./model";

const p = (id: string, currency: string): Portfolio => ({ id, name: id, kind: "casino", currency, color: "#fff", neutral: 2, big: 100, limit: 200 });
const e = (pid: string, date: string, won: number, lost: number, staked = 0) => ({ id: pid + date + won + lost, pid, date, won, lost, staked, note: "" });

function data(): Data {
  const d = emptyData();
  d.portfolios = [p("a", "EUR"), p("b", "SOL"), p("c", "ZZZ")];
  d.settings.perEur = { SOL: 0.02, USD: 1.1 };
  d.entries = [e("a", "2026-08-01", 0.1, 0), e("a", "2026-08-01", 0.2, 0), e("a", "2026-08-02", 0, 50, 80), e("b", "2026-08-02", 1, 0), e("c", "2026-08-03", 999, 0)];
  return d;
}

describe("calculs", () => {
  it("additionne sans erreur de virgule", () => {
    expect(buildView(data(), "a").days.get("2026-08-01")!.net).toBe(0.3);
  });
  it("convertit la vue Tout et écarte les devises sans cours", () => {
    const v = buildView(data(), null);
    expect(v.days.get("2026-08-02")!.net).toBe(0);
    expect(v.missing.map((x) => x.id)).toEqual(["c"]);
    expect(sumMonth(v.days, "2026-08")).toEqual({ won: 50.3, lost: 50, staked: 80, net: 0.3, count: 4 });
  });
  it("retrouve le mois de la capture Axiom", () => {
    const d = emptyData();
    d.portfolios = [p("a", "USD")];
    const loss: [number, number][] = [[1, 2.434], [2, 1.836], [4, 45.02], [6, 13.62], [7, 32.28], [8, 14.82], [11, 65.23], [12, 5.33], [13, 70.45], [16, 55.18]];
    d.entries = [...loss.map(([j, x]) => e("a", `2026-08-${String(j).padStart(2, "0")}`, 0, x)), e("a", "2026-08-10", 14.54, 0)];
    const v = buildView(d, "a");
    expect(sumMonth(v.days, "2026-08").net).toBe(-291.66);
    expect(dayStats(v.days, "2026-08")).toMatchObject({ up: 1, down: 10, upSum: 14.54, downSum: 306.2 });
  });
  it("choisit la couleur", () => {
    const r = p("a", "EUR");
    const s = (net: number) => ({ won: 0, lost: 0, staked: 0, net, count: 1 });
    expect([undefined, s(-2), s(-2.01), s(2.01), s(100)].map((x) => tone(x, r))).toEqual(["none", "flat", "loss", "gain", "big"]);
  });
  it("gère les dates", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftDay("2026-03-28", 2)).toBe("2026-03-30");
    const w = weeks("2026-08");
    expect(w.length).toBe(6);
    expect(w[0].indexOf("2026-08-01")).toBe(5);
    expect(w[5][0]).toBe("2026-08-31");
  });
  it("cumule et compte les séries", () => {
    const v = buildView(data(), "a");
    expect(cumulative(v.days, "2026-08-01", "2026-08-03").map((x) => x.total)).toEqual([0.3, -49.7, -49.7]);
    expect(bestStreak(v.days)).toBe(1);
  });
  it("suit la limite", () => {
    expect(limitUse(-150, 200)).toEqual({ lost: 150, part: 0.75 });
    expect(limitUse(50, 200)!.part).toBe(0);
    expect(limitUse(-50, null)).toBeNull();
  });
  it("calcule les taux", () => {
    expect(rate("SOL", "EUR", { SOL: 0.02 })).toBe(50);
    expect(rate("USD", "EUR", {})).toBeNull();
  });
  it("lit les montants tapés", () => {
    expect(["", "12,5", "1 250,50", "1.250,50", "1,250.50", ".5", "abc", "-4", "1.2.3"].map(parseAmount)).toEqual([0, 12.5, 1250.5, 1250.5, 1250.5, 0.5, null, null, null]);
  });
  it("suit le solde et la pire baisse", () => {
    const d = emptyData();
    d.portfolios = [{ ...p("a", "EUR"), capital: 100 }, { ...p("b", "SOL"), capital: 1, kind: "savings" }, p("c", "EUR")];
    d.settings.perEur = { SOL: 0.02 };
    d.entries = [e("a", "2026-01-01", 100, 0), e("a", "2026-01-02", 0, 150), e("a", "2026-01-03", 20, 0), e("b", "2026-01-02", 0, 0, 2), e("c", "2026-01-01", 999, 0)];
    expect(bankroll(d, "a")).toEqual({ invested: 100, net: -30, balance: 70, pct: -30, dip: 150, dipPct: 75 });
    expect(bankroll(d, "b")).toMatchObject({ invested: 3, balance: 3, dip: 0 });
    expect(bankroll(d, "c")).toBeNull();
    expect(bankroll(d, null)).toMatchObject({ invested: 250, balance: 220 });
  });
  it("répartit par plateforme et par étiquette", () => {
    const d = emptyData();
    d.portfolios = [p("a", "EUR")];
    d.entries = [{ ...e("a", "2026-01-01", 10, 0), platform: "Stake", tags: ["slots", "live"] }, { ...e("a", "2026-01-02", 0, 4), platform: "Duel", tags: ["slots"] }, e("a", "2026-01-03", 50, 0)];
    const v = buildView(d, "a");
    expect(breakdown(v, "platform", "2026-01-01", "2026-12-31").map((x) => [x.name, x.net])).toEqual([["Stake", 10], ["Duel", -4]]);
    expect(breakdown(v, "tags", "2026-01-01", "2026-12-31")).toEqual([{ name: "live", net: 10, count: 1 }, { name: "slots", net: 6, count: 2 }]);
    expect(breakdown(v, "tags", "2026-01-02", "2026-01-02")).toHaveLength(1);
    expect(parseTags(" slots, Live,SLOTS,, ")).toEqual(["slots", "Live"]);
    expect(suggestions(d.entries, "a", "platform", ["duel", "Autre"])).toEqual(["Duel", "Stake", "Autre"]);
  });
  it("signale un gros win une seule fois", () => {
    const a = emptyData();
    a.portfolios = [p("a", "EUR")];
    const b = { ...a, entries: [e("a", "2026-01-01", 120, 0)] };
    const c = { ...b, entries: [...b.entries, e("a", "2026-01-01", 5, 0)] };
    expect(consequences(a, b, "a", "2026-01-01").big?.net).toBe(120);
    expect(consequences(b, c, "a", "2026-01-01").big).toBeNull();
    const l = { ...a, entries: [e("a", "2026-01-01", 0, 170)] };
    expect(consequences(a, l, "a", "2026-01-01").alert).toBe("a : 85 % de ta limite du mois est perdue.");
  });
});
