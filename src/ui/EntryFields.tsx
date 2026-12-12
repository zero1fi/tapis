import type { Dispatch, Ref, SetStateAction } from "react";
import { parseAmount, parseTags } from "../lib/calc";
import { symbol, typed } from "../lib/format";
import { KINDS, uid, type Entry, type Portfolio } from "../lib/model";
import { Field } from "./bits";

export const blank = { won: "", lost: "", staked: "", platform: "", tags: "", note: "" };
export type Draft = typeof blank;

export const toDraft = (e: Entry): Draft => ({
  won: typed(e.won || null),
  lost: typed(e.lost || null),
  staked: typed(e.staked || null),
  platform: e.platform ?? "",
  tags: (e.tags ?? []).join(", "),
  note: e.note,
});

/** Donne l'entrée prête à enregistrer, ou le message d'erreur à afficher. */
export function fromDraft(f: Draft, pid: string, date: string, id?: string): Entry | string {
  const [won, lost, staked] = [f.won, f.lost, f.staked].map(parseAmount);
  if (won === null || lost === null || staked === null) return "Un des montants n'est pas un nombre positif.";
  if (!won && !lost && !staked) return "Note au moins un montant.";
  return { id: id ?? uid(), pid, date, won, lost, staked, note: f.note.trim(), platform: f.platform.trim(), tags: parseTags(f.tags) };
}

function Ideas({ list, active, onPick, label }: { list: string[]; active: string[]; onPick: (v: string) => void; label: string }) {
  if (!list.length) return null;
  const on = active.map((a) => a.toLowerCase());
  return (
    <div className="ideas" role="group" aria-label={label}>
      {list.map((v) => <button key={v} type="button" aria-pressed={on.includes(v.toLowerCase())} onClick={() => onPick(v)}>{v}</button>)}
    </div>
  );
}

interface Props {
  f: Draft;
  onChange: Dispatch<SetStateAction<Draft>>;
  portfolio: Portfolio;
  platforms: string[];
  tags: string[];
  first: Ref<HTMLInputElement>;
  /** Mini-fenêtre : juste les montants et la plateforme */
  compact?: boolean;
}

export function EntryFields({ f, onChange, portfolio, platforms, tags, first, compact }: Props) {
  const words = KINDS[portfolio.kind];
  const unit = symbol(portfolio.currency);
  const put = (k: keyof Draft, v: string) => onChange((d) => ({ ...d, [k]: v }));
  const chosen = parseTags(f.tags);
  const toggleTag = (t: string) => {
    const without = chosen.filter((x) => x.toLowerCase() !== t.toLowerCase());
    put("tags", (without.length < chosen.length ? without : [...chosen, t]).join(", "));
  };
  const platform = <Field label="Plateforme" placeholder="Optionnel" value={f.platform} onChange={(e) => put("platform", e.target.value)} maxLength={24} />;
  const ideas = <Ideas label="Plateformes proposées" list={platforms} active={[f.platform.trim()]} onPick={(v) => put("platform", v === f.platform ? "" : v)} />;

  return (
    <>
      <div className="two">
        <Field className="big up" label={words.won} inputMode="decimal" placeholder="0" unit={unit} value={f.won} onChange={(e) => put("won", e.target.value)} inputRef={first} />
        <Field className="big down" label={words.lost} inputMode="decimal" placeholder="0" unit={unit} value={f.lost} onChange={(e) => put("lost", e.target.value)} />
      </div>
      {compact ? (
        <>{platform}{ideas}</>
      ) : (
        <>
          <div className="two">
            <Field label={words.staked} title="Ne change pas le net" inputMode="decimal" placeholder="Optionnel" unit={unit} value={f.staked} onChange={(e) => put("staked", e.target.value)} />
            {platform}
          </div>
          {ideas}
          <Field label="Étiquettes" placeholder="slots, live" value={f.tags} onChange={(e) => put("tags", e.target.value)} maxLength={120} />
          <Ideas label="Étiquettes déjà utilisées" list={tags} active={chosen} onPick={toggleTag} />
          <Field label="Note" placeholder="Optionnel" value={f.note} onChange={(e) => put("note", e.target.value)} maxLength={200} />
        </>
      )}
    </>
  );
}
