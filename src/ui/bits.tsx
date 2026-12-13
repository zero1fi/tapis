import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type Ref, type RefObject } from "react";
import { parseAmount } from "../lib/calc";
import { CURRENCIES, money, symbol } from "../lib/format";
import type { Kind } from "../lib/model";

const GLYPH: Record<Kind | "all", ReactNode> = {
  casino: <path d="M20 11c3 4.200 7 6.200 7 9.800 0 3.200-4 4.400-5.800 1.900.2 2.400 1 4 2.300 5.300h-7c1.300-1.300 2.100-2.900 2.300-5.300C17 25.200 13 24 13 20.800c0-3.600 4-5.600 7-9.800Z" />,
  bets: <path fillRule="evenodd" d="M20 11.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17Zm0 4.700 3.600 2.600-1.400 4.300h-4.400l-1.400-4.300Z" />,
  trading: <path d="M14 18h1.800v-4h1.400v4H19v7h-1.800v3h-1.400v-3H14zM21 14h1.800v-3h1.400v3H26v8h-1.800v4h-1.400v-4H21z" />,
  savings: <path d="M13 24.500h14V28H13zM13 19h14v3.500H13zM15 13.500h14V17H15z" />,
  custom: <path d="M18.200 12h3.600v6.200H28v3.600h-6.200V28h-3.600v-6.200H12v-3.600h6.200z" />,
  all: <path d="M13 13h6v6h-6zM21 13h6v6h-6zM13 21h6v6h-6zM21 21h6v6h-6z" />,
};

/** Jeton de table : la couleur et le dessin identifient l'activité. */
export function Chip({ kind, color, size = 32 }: { kind: Kind | "all"; color: string; size?: number }) {
  return (
    <svg className="chip" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill={color} />
      <circle cx="20" cy="20" r="16.5" fill="none" stroke="#efe9da" strokeWidth="5" strokeDasharray="7.2 10.079" strokeDashoffset="3.6" />
      <circle cx="20" cy="20" r="12.8" fill="#101614" />
      <g fill={color}>{GLYPH[kind]}</g>
    </svg>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return <img src="/favicon.svg" width={size} height={size} alt="" draggable={false} />;
}

/** Compteur mécanique : chaque chiffre roule jusqu'à sa valeur. */
export function Digits({ text }: { text: string }) {
  const chars = [...text];
  return (
    <span className="digits" aria-label={text} role="img">
      {chars.map((c, i) => {
        const key = chars.length - i;
        if (!/\d/.test(c)) return <span key={`s${key}`} aria-hidden="true">{c === " " || c === " " ? " " : c}</span>;
        return (
          <span key={key} className="digit" aria-hidden="true">
            <span style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${i * 18}ms` }}>
              {[..."0123456789"].map((n) => <i key={n}>{n}</i>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

const PATHS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  share: "M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v7h14v-7",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  close: "M6 6l12 12M18 6L6 18",
  min: "M6 12h12",
  max: "M6.5 6.5h11v11h-11z",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  check: "M5 12.5l4.5 4.5L19 7.5",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.6M12 17v.01",
} as const;

export function Icon({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; unit?: string; inputRef?: Ref<HTMLInputElement> };

export function Field({ label, hint, unit, inputRef, type, className = "", ...rest }: FieldProps) {
  const id = useId();
  const [show, setShow] = useState(false);
  const secret = type === "password";
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <input id={id} ref={inputRef} type={secret ? (show ? "text" : "password") : type ?? "text"} autoComplete="off" spellCheck={false} {...rest} />
        {unit && <span className="unit">{unit}</span>}
        {secret && (
          <button type="button" className={`icon ${show ? "on" : ""}`} onClick={() => setShow(!show)} aria-label={show ? "Cacher" : "Afficher"}>
            <Icon name="eye" />
          </button>
        )}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

/** Devises courantes, ou un code libre avec « Autre ». */
export function CurrencyField({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
  const id = useId();
  const [free, setFree] = useState(!CURRENCIES.includes(value));
  const pick = (v: string) => {
    setFree(v === "?");
    onChange(v === "?" ? "" : v);
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <select id={id} value={free ? "?" : value} onChange={(e) => pick(e.target.value)}>
          {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          <option value="?">Autre</option>
        </select>
        {free && (
          <input
            className="code" autoFocus aria-label="Code de la devise" placeholder="Code, ex. JPY" maxLength={8} value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          />
        )}
      </div>
    </div>
  );
}

/** Largeur réelle d'un bloc, pour dessiner les graphiques au pixel. */
export function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return [ref, w];
}

interface ThresholdProps {
  neutral: string;
  big: string;
  currency: string;
  onNeutral: (v: string) => void;
  onBig: (v: string) => void;
}

/** Les deux seuils de couleur du calendrier, avec un exemple sous les yeux. */
export function Thresholds({ neutral, big, currency, onNeutral, onBig }: ThresholdProps) {
  const unit = symbol(currency);
  return (
    <fieldset className="thresholds">
      <legend>Couleur des cases du calendrier</legend>
      <div className="two">
        <Field label="Case jaune entre ±" inputMode="decimal" unit={unit} value={neutral} onChange={(e) => onNeutral(e.target.value)} hint="Journée presque à zéro." />
        <Field label="Case dorée dès" inputMode="decimal" unit={unit} placeholder="Jamais" value={big} onChange={(e) => onBig(e.target.value)} hint="Net de la journée." />
      </div>
      <Legend neutral={neutral} big={big} currency={currency} />
    </fieldset>
  );
}

/** Ce que veulent dire les couleurs, avec les montants choisis. */
export function Legend({ neutral, big, currency }: { neutral: string; big: string; currency: string }) {
  const n = parseAmount(neutral) ?? 0;
  const b = parseAmount(big) ?? 0;
  const m = (x: number) => money(x, currency, true);
  return (
    <div className="legend" aria-label="Exemple des couleurs du calendrier">
      <span className="t-loss"><b>{m(-(n * 2 || 10))}</b><small>Perte</small></span>
      <span className="t-flat"><b>{n ? `± ${money(n, currency)}` : m(0)}</b><small>Presque zéro</small></span>
      <span className="t-gain"><b>{m(b > 0 ? Math.max(n * 2, b / 2) : n * 2 || 10)}</b><small>Gain</small></span>
      {b > 0 && <span className="t-big"><b>{m(b)}</b><small>Gros win</small></span>}
    </div>
  );
}

