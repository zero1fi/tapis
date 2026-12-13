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
    // Ouvre la page avec ?demo pour un compte « demo » (mot de passe demo1234) qui joue tous les jours
    case "accounts": if (location.search.includes("demo") && !db.size) db.set("demo", { password: "demo1234", key: key(), data: demo() }); return [...db.keys()] as T;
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

function demo(): string {
  const day = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const nets = [-60, -35, -120, 40, -80, -25, 15, -50];
  const entries = nets.map((n, i) => ({ id: `d${i}`, pid: "c", date: day(i + 1), won: Math.max(0, n), lost: Math.max(0, -n), staked: 0, note: "" }));
  return JSON.stringify({
    version: 1,
    portfolios: [{ id: "c", name: "Casino", kind: "casino", currency: "EUR", color: "#a78bfa", neutral: 2, big: 100, limit: null, capital: null }],
    entries,
    settings: { base: "EUR", neutral: 2, big: 100, limit: null, perEur: {}, ratesAt: null },
  });
}
