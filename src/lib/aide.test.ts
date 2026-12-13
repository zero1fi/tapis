import { describe, expect, it } from "vitest";
import { advice, afterLoss, signals, workTime } from "./aide";
import { emptyData, type Data } from "./model";

const TODAY = "2026-12-13";
function data(nets: [string, number][], kind: "casino" | "trading" = "casino"): Data {
  const d = emptyData();
  d.portfolios = [{ id: "c", name: "Casino", kind, currency: "EUR", color: "#fff", neutral: 2, big: 100, limit: null }];
  d.entries = nets.map(([date, n], i) => ({ id: String(i), pid: "c", date, won: Math.max(0, n), lost: Math.max(0, -n), staked: 0, note: "" }));
  return d;
}

describe("aide", () => {
  it("compte les jours d'affilée et les pertes à la suite", () => {
    const s = signals(data([["2026-12-09", 20], ["2026-12-10", -5], ["2026-12-11", -5], ["2026-12-12", -5]]), TODAY);
    expect(s.streak).toBe(4);
    expect(s.lossRun).toBe(3);
    expect(s.days30).toBe(4);
  });

  it("une journée sans jeu casse la série", () => {
    expect(signals(data([["2026-12-10", -5], ["2026-12-12", -5]]), TODAY).streak).toBe(1);
  });

  it("ignore le trading", () => {
    const s = signals(data([["2026-12-12", -5]], "trading"), TODAY);
    expect(s.any).toBe(false);
    expect(advice(s, { on: true, hourly: null })).toEqual([]);
  });

  it("repère la soirée où l'on court après ses pertes", () => {
    const s = signals(data([[TODAY, -10], [TODAY, -10], [TODAY, 5]]), TODAY);
    expect(advice(s, { on: true, hourly: null })[0].id).toBe("chase");
  });

  it("traduit une perte en temps de travail", () => {
    expect(workTime(120, 12)).toBe("10 h de travail");
    expect(workTime(5, 12)).toBe("25 min de travail");
    expect(workTime(1000, 12)).toBe("2 semaines de travail");
    expect(workTime(100, null)).toBeNull();
    const s = signals(data([[TODAY, -60]]), TODAY);
    expect(afterLoss(60, "EUR", s, { on: true, hourly: 12 }).title).toContain("5 h de travail");
  });
});
