import { isTauri } from "@tauri-apps/api/core";
import { emitTo, listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import type { Opened } from "./lib/api";
import { emptyData, type Data } from "./lib/model";
import { StoreProvider } from "./lib/store";
import { Auth } from "./ui/Auth";
import { Desk } from "./ui/Desk";
import { TitleBar } from "./ui/TitleBar";
import { UpdateProvider, UpdateSheet } from "./ui/Update";

function parse(raw: string): Data {
  const base = emptyData();
  const d = JSON.parse(raw) as Partial<Data>;
  return { ...base, ...d, settings: { ...base.settings, ...d.settings } };
}

export function App() {
  const [open, setOpen] = useState<{ pseudo: string; data: Data } | null>(null);
  const closed = !open;

  // Aucun compte ouvert : la mini-fenêtre doit le savoir
  useEffect(() => {
    if (!closed || !isTauri()) return;
    const off = listen("quick:hello", () => void emitTo("quick", "quick:state", { open: false, portfolios: [], platforms: {} }));
    return () => void off.then((f) => f());
  }, [closed]);

  return (
    <UpdateProvider>
      <TitleBar />
      {open ? (
        <StoreProvider pseudo={open.pseudo} initial={open.data} onLogout={() => setOpen(null)}>
          <Desk />
        </StoreProvider>
      ) : (
        <Auth onOpen={(o: Opened) => setOpen({ pseudo: o.pseudo, data: parse(o.data) })} />
      )}
      <UpdateSheet />
    </UpdateProvider>
  );
}
