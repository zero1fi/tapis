// Uniquement pour « npm run web ». N'est pas inclus dans l'application.
const db = new Map<string, { password: string; key: string; data: string }>();
let me: string | null = null;

export async function fake<T>(cmd: string, a: Record<string, unknown>): Promise<T> {
  await new Promise((r) => setTimeout(r, 120));
  const id = String(a.pseudo ?? me);
  const acc = db.get(id);
  const open = (recovery: string | null) => ({ pseudo: (me = id), data: db.get(id)!.data, recovery }) as T;
  const key = () => "DEMO-" + crypto.randomUUID().slice(0, 23).toUpperCase();
  switch (cmd) {
    case "accounts": return [...db.keys()] as T;
    case "create_account": {
      if (acc) throw "ERR_EXISTS";
      db.set(id, { password: String(a.password), key: key(), data: String(a.data) });
      return open(db.get(id)!.key);
    }
    case "login": if (acc?.password !== a.password) throw "ERR_SECRET"; return open(null);
    case "recover": if (!acc || acc.key !== a.key) throw "ERR_SECRET"; acc.password = String(a.password); acc.key = key(); return open(acc.key);
    case "save": acc!.data = String(a.data); return undefined as T;
    case "change_password": if (acc!.password !== a.old) throw "ERR_SECRET"; acc!.password = String(a.password); return undefined as T;
    case "new_recovery_key": if (acc!.password !== a.password) throw "ERR_SECRET"; return (acc!.key = key()) as T;
    case "delete_account": if (acc!.password !== a.password) throw "ERR_SECRET"; db.delete(id); me = null; return undefined as T;
    case "get_prefs": return { tray: true, shortcut: "Ctrl+Alt+N", reminder: "", autostart: false, updates: true, version: "0.3.0" } as T;
    // Ouvre la page avec ?maj pour voir la fenêtre de mise à jour
    case "check_update": return (location.search.includes("maj") ? { version: "9.9.9", notes: "Une nouveauté\nUne autre" } : null) as T;
    case "install_update": throw "ERR_UPDATE";
    case "logout": me = null; return undefined as T;
    default: return true as T;
  }
}
