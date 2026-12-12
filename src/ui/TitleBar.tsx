import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Icon, Logo } from "./bits";
import { useUpdater } from "./Update";

export function TitleBar() {
  const win = isTauri() ? getCurrentWindow() : null;
  const { found, open, setOpen } = useUpdater();
  return (
    <header className="titlebar" data-tauri-drag-region>
      <div className="brand" data-tauri-drag-region><Logo size={18} /> Tapis</div>
      <div className="winbtns">
        {found && !open && <button className="newv" onClick={() => setOpen(true)}>Mettre à jour en {found.version}</button>}
        <button tabIndex={-1} aria-label="Réduire" onClick={() => win?.minimize()}><Icon name="min" size={16} /></button>
        <button tabIndex={-1} aria-label="Agrandir" onClick={() => win?.toggleMaximize()}><Icon name="max" size={16} /></button>
        <button tabIndex={-1} aria-label="Fermer" className="x" onClick={() => win?.close()}><Icon name="close" size={16} /></button>
      </div>
    </header>
  );
}
