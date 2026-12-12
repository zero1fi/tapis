import { useEffect, useRef, useState } from "react";
import { api, errorText } from "../lib/api";
import { bankroll, dayStats, sumMonth, tone, weeks, type Tone, type View } from "../lib/calc";
import { dayName, money, monthName, percent, short } from "../lib/format";
import { KINDS, type Portfolio } from "../lib/model";
import { useStore } from "../lib/store";
import { Icon } from "./bits";

type What = "month" | "day";
type Amounts = "show" | "pct" | "hide";

const W = 1200, P = 64;
const INK = "#efe9da", SOFT = "#a9b3ac", GAIN = "#45cf93", LOSS = "#f2607a", FLAT = "#e2c45a";
const big = (px: number, w = 800) => `${w} ${px}px "Big Shoulders Variable"`;
const text = (px: number, w = 500) => `${w} ${px}px "Hanken Grotesk Variable"`;
const colorOf = (n: number) => (n > 0 ? GAIN : n < 0 ? LOSS : INK);

interface Job {
  view: View;
  own?: Portfolio;
  day: string;
  what: What;
  amounts: Amounts;
  /** Argent mis, pour les pourcentages */
  invested: number;
  pseudo: string;
  logo: HTMLImageElement;
}

function gold(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number) {
  const g = x.createLinearGradient(l, t, l + w * 0.6, t + h);
  g.addColorStop(0, "#ffe08a");
  g.addColorStop(0.6, "#eeb02f");
  g.addColorStop(1, "#d99412");
  return g;
}

/** Réduit la police jusqu'à ce que le texte tienne. */
function fit(x: CanvasRenderingContext2D, s: string, px: number, max: number, font: (n: number) => string) {
  let n = px;
  do x.font = font(n--);
  while (x.measureText(s).width > max && n > 12);
}

function paint(cv: HTMLCanvasElement, j: Job) {
  const { view, own, day, what, amounts } = j;
  const c = view.rules.currency;
  const month = day.slice(0, 7);
  const grid = weeks(month);
  const cw = (W - 2 * P) / 7;
  const ch = 112;
  const H = what === "month" ? 560 + grid.length * ch + 108 : 675;
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d")!;
  const write = (n: number, tight = false) => (amounts === "pct" ? percent((n / j.invested) * 100) : tight ? short(n, c, true) : money(n, c, true));

  x.fillStyle = "#0c1110";
  x.fillRect(0, 0, W, H);
  const lamp = x.createRadialGradient(W * 0.6, -120, 0, W * 0.6, -120, 1000);
  lamp.addColorStop(0, "#25443a");
  lamp.addColorStop(0.5, "#15221e");
  lamp.addColorStop(1, "rgba(12,17,16,0)");
  x.fillStyle = lamp;
  x.fillRect(0, 0, W, H);

  const s = what === "day" ? view.days.get(day) : sumMonth(view.days, month);
  const net = s?.net ?? 0;
  const t: Tone = what === "day" ? tone(s, view.rules) : "none";
  const win = t === "big";
  if (win) {
    x.fillStyle = gold(x, 0, 0, W, H);
    x.fillRect(0, 0, W, H);
  }
  const ink = win ? "#2c1e00" : INK;
  const soft = win ? "#5c430a" : SOFT;

  // En-tête
  x.textBaseline = "alphabetic";
  x.fillStyle = ink;
  x.textAlign = "left";
  fit(x, own?.name ?? "Tout", 52, 560, (n) => big(n, 700));
  x.fillText(own?.name ?? "Tout", P, 112);
  x.textAlign = "right";
  x.fillStyle = soft;
  x.font = text(32);
  x.fillText(what === "month" ? monthName(month) : `${dayName(day)} ${day.slice(0, 4)}`, W - P, 108);

  // Grand chiffre
  const stats = dayStats(view.days, month);
  const word = { big: "Gros win", gain: "Jour gagnant", loss: "Jour perdant", flat: "Jour neutre", none: "Rien de noté" }[t];
  const hero = amounts !== "hide" ? write(net) : what === "day" ? word : `${stats.up} sur ${stats.up + stats.down}`;
  x.textAlign = "left";
  x.fillStyle = win ? ink : t === "flat" ? FLAT : amounts === "hide" && what === "month" ? INK : colorOf(net);
  fit(x, hero, what === "month" ? 210 : 290, W - 2 * P, big);
  x.fillText(hero, P - 4, what === "month" ? 318 : 410);

  if (what === "day") {
    x.fillStyle = soft;
    x.font = text(36);
    if (amounts !== "hide" && win) x.fillText("Gros win", P, 470);
    if (amounts === "show" && s && s.staked > 0) x.fillText(`${KINDS[own?.kind ?? "casino"].staked} ${money(s.staked, c)}`, P, win ? 520 : 470);
  } else {
    x.fillStyle = SOFT;
    x.font = text(30);
    const days = `${stats.up} ${stats.up > 1 ? "jours gagnants" : "jour gagnant"}, ${stats.down} ${stats.down > 1 ? "perdants" : "perdant"}`;
    x.fillText(amounts === "hide" ? "jours gagnants" : days, P, 370);
    const swing = stats.upSum + stats.downSum;
    if (swing) {
      const w = W - 2 * P;
      const g = (stats.upSum / swing) * w;
      x.fillStyle = LOSS;
      x.fillRect(P, 396, w, 8);
      x.fillStyle = GAIN;
      x.fillRect(P, 396, g, 8);
      if (g > 0 && g < w) {
        x.fillStyle = "#14201c";
        x.fillRect(P + g - 2, 396, 4, 8);
      }
    }

    // Calendrier
    const top = 490;
    x.font = text(24);
    x.fillStyle = SOFT;
    ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].forEach((d, i) => x.fillText(d, P + i * cw + 14, top - 18));
    const peak = Math.max(1e-9, ...grid.flat().map((d) => Math.abs((d && view.days.get(d)?.net) || 0)));
    grid.forEach((w, wi) => w.forEach((d, i) => {
      const l = P + i * cw;
      const u = top + wi * ch;
      const v = d ? view.days.get(d) : undefined;
      const k = tone(v, view.rules);
      const a = v ? 0.35 + 0.65 * Math.sqrt(Math.abs(v.net) / peak) : 0;
      if (v) {
        x.fillStyle = k === "big" ? gold(x, l, u, cw, ch) : k === "flat" ? "rgba(206,170,60,.24)" : k === "gain" ? `rgba(45,178,120,${0.46 * a})` : `rgba(214,58,90,${0.5 * a})`;
        x.fillRect(l, u, cw, ch);
      }
      x.strokeStyle = "rgba(239,233,218,.2)";
      x.lineWidth = 1.5;
      x.strokeRect(l, u, cw, ch);
      if (!d) return;
      x.textAlign = "left";
      x.fillStyle = k === "big" ? "#2c1e00" : SOFT;
      x.font = text(22);
      x.fillText(String(Number(d.slice(8))), l + 13, u + 32);
      if (!v || amounts === "hide") return;
      const label = write(v.net, true);
      x.textAlign = "right";
      x.fillStyle = { big: "#2c1e00", gain: "#7be6b5", loss: "#ff9fb0", flat: "#f2d878", none: INK }[k];
      fit(x, label, 38, cw - 24, (n) => big(n, 700));
      x.fillText(label, l + cw - 12, u + ch - 16);
    }));
  }

  // Bas
  x.textAlign = "left";
  x.drawImage(j.logo, P, H - 76, 36, 36);
  x.fillStyle = ink;
  x.font = big(34, 700);
  x.fillText("Tapis", P + 50, H - 46);
  if (j.pseudo) {
    x.textAlign = "right";
    x.fillStyle = soft;
    x.font = text(28);
    x.fillText(j.pseudo, W - P, H - 48);
  }
}

const blobOf = (cv: HTMLCanvasElement) => new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("image vide"))), "image/png"));

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="lbl">{label}</span>
      <div className="seg">{options.map(([k, t]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{t}</button>)}</div>
    </div>
  );
}

export function Share({ view, own, day, onClose }: { view: View; own?: Portfolio; day: string; onClose: () => void }) {
  const { data, pseudo, toast } = useStore();
  const ref = useRef<HTMLCanvasElement>(null);
  const [what, setWhat] = useState<What>("month");
  const [amounts, setAmounts] = useState<Amounts>("show");
  const [named, setNamed] = useState(false);
  // Les % n'ont de sens que si chaque portfolio affiché a un capital
  const all = (own ? [own] : data.portfolios).every((p) => p.capital);
  const invested = all ? bankroll(data, own?.id ?? null)?.invested ?? 0 : 0;

  useEffect(() => {
    let live = true;
    const logo = new Image();
    logo.src = "/favicon.svg";
    void Promise.all([logo.decode(), document.fonts.load(big(40)), document.fonts.load(text(40))]).then(() => {
      if (live && ref.current) paint(ref.current, { view, own, day, what, amounts, invested, pseudo: named ? pseudo : "", logo });
    });
    return () => { live = false; };
  }, [view, own, day, what, amounts, named, invested, pseudo]);

  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blobOf(ref.current!) })]);
      toast({ text: "Image copiée, colle-la où tu veux" });
    } catch {
      toast({ text: "Copie impossible. Enregistre l'image à la place.", tone: "bad" });
    }
  };
  const save = async () => {
    try {
      const png = ref.current!.toDataURL("image/png").split(",")[1];
      if (await api.saveImage(`tapis-${what === "month" ? day.slice(0, 7) : day}.png`, png)) toast({ text: "Image enregistrée" });
    } catch (e) {
      toast({ text: errorText(e), tone: "bad" });
    }
  };

  return (
    <div className="over" role="dialog" aria-modal="true" aria-label="Partager une image" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="share">
        <div className="preview"><canvas ref={ref} /></div>
        <div className="sharebar">
          <header><h1>Partager</h1><button className="icon" aria-label="Fermer" autoFocus onClick={onClose}><Icon name="close" /></button></header>
          <Choice label="Image" value={what} onChange={setWhat} options={[["month", "Le mois"], ["day", "Le jour"]]} />
          <Choice label="Montants" value={amounts} onChange={setAmounts} options={[["show", "Visibles"], ...(invested ? [["pct", "En %"] as [Amounts, string]] : []), ["hide", "Cachés"]]} />
          {!invested && <p className="hint">Indique un capital de départ dans {own ? "ce portfolio" : "chaque portfolio"} pour partager en %.</p>}
          <label className="check"><input type="checkbox" checked={named} onChange={(e) => setNamed(e.target.checked)} /> Afficher mon pseudo</label>
          <button className="btn" onClick={copy}><Icon name="copy" /> Copier l'image</button>
          <button className="btn ghost" onClick={save}>Enregistrer sur le PC</button>
        </div>
      </div>
    </div>
  );
}
