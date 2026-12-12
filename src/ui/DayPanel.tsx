import { useEffect, useRef, useState, type FormEvent } from "react";
import { round, suggestions, tone, type View } from "../lib/calc";
import { dayName, money } from "../lib/format";
import { KINDS, type Entry, type Portfolio } from "../lib/model";
import { useStore } from "../lib/store";
import { Chip, Icon } from "./bits";
import { blank, EntryFields, fromDraft, toDraft } from "./EntryFields";

interface Props {
  view: View;
  day: string;
  today: string;
  own?: Portfolio;
  focus: number;
  onDay: (d: string) => void;
}

export function DayPanel({ view, day, today, own, focus, onDay }: Props) {
  const { data, update, saveEntry, toast } = useStore();
  const [pick, setPick] = useState(own?.id ?? data.portfolios[0].id);
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const first = useRef<HTMLInputElement>(null);
  const seen = useRef(focus);

  const target = own ?? data.portfolios.find((p) => p.id === (editing?.pid ?? pick)) ?? data.portfolios[0];
  const list = view.entries.filter((e) => e.date === day);
  const sum = view.days.get(day);

  const reset = () => {
    setF(blank);
    setEditing(null);
    setError("");
  };

  useEffect(reset, [own?.id]);
  useEffect(() => {
    if (editing && editing.date !== day) reset();
    setError("");
  }, [day]);
  useEffect(() => {
    if (focus !== seen.current) first.current?.focus();
    seen.current = focus;
  }, [focus]);

  function submit(e: FormEvent) {
    e.preventDefault();
    first.current?.focus();
    const entry = fromDraft(f, target.id, day, editing?.id);
    if (typeof entry === "string") return setError(entry);
    void saveEntry(entry, !!editing);
    reset();
  }

  const edit = (e: Entry) => {
    setEditing(e);
    setError("");
    setF(toDraft(e));
    first.current?.focus();
  };

  const remove = (e: Entry) => {
    if (editing?.id === e.id) reset();
    update((d) => ({ ...d, entries: d.entries.filter((x) => x.id !== e.id) }));
    const undo = () => update((d) => (d.portfolios.some((p) => p.id === e.pid) ? { ...d, entries: [...d.entries, e] } : d));
    toast({ text: "Entrée supprimée", action: { label: "Annuler", run: undo } });
  };

  return (
    <aside className="panel">
      <div className={`dayhead t-${tone(sum, view.rules)}`}>
        <div className="datepick">
          <h2>{dayName(day)}</h2>
          <input
            type="date" aria-label="Choisir une date" title="Choisir une date" value={day} max={today}
            onChange={(e) => e.target.value && e.target.value <= today && onDay(e.target.value)}
            onClick={(e) => e.currentTarget.showPicker?.()}
          />
        </div>
        <strong key={`${day}${sum?.net}`}>{sum ? money(sum.net, view.rules.currency, true) : "Rien de noté"}</strong>
      </div>

      <form onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && reset()}>
        {!own && (
          <div className="field">
            <label htmlFor="pp">Portfolio</label>
            <div className="box">
              <Chip kind={target.kind} color={target.color} size={22} />
              <select id="pp" value={target.id} disabled={!!editing} onChange={(e) => setPick(e.target.value)}>
                {data.portfolios.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>
        )}
        <EntryFields
          f={f} onChange={setF} portfolio={target} first={first}
          platforms={suggestions(data.entries, target.id, "platform", KINDS[target.kind].platforms)}
          tags={suggestions(data.entries, target.id, "tags")}
        />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn">{editing ? "Enregistrer" : "Ajouter"}</button>
          {editing && <button type="button" className="btn ghost" onClick={reset}>Annuler</button>}
        </div>
      </form>

      <ul className="entries">
        {list.map((e) => {
          const p = data.portfolios.find((x) => x.id === e.pid)!;
          const net = round(e.won - e.lost);
          return (
            <li key={e.id} className={editing?.id === e.id ? "on" : ""}>
              {!own && <Chip kind={p.kind} color={p.color} size={26} />}
              <div>
                <b className={net > 0 ? "up" : net < 0 ? "down" : ""}>{money(net, p.currency, true)}</b>
                {e.staked > 0 && <span>{KINDS[p.kind].staked} {money(e.staked, p.currency)}</span>}
                {(e.platform || !!e.tags?.length) && <span>{[e.platform, ...(e.tags ?? [])].filter(Boolean).join(", ")}</span>}
                {e.note && <span>{e.note}</span>}
              </div>
              <button className="icon" aria-label="Modifier l'entrée" onClick={() => edit(e)}><Icon name="edit" size={16} /></button>
              <button className="icon" aria-label="Supprimer l'entrée" onClick={() => remove(e)}><Icon name="trash" size={16} /></button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
