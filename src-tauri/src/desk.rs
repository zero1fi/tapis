//! Ce qui touche a Windows : icone pres de l'horloge, raccourci clavier, mini-fenetre, rappel du soir.
//! Ces reglages sont hors du coffre chiffre, car ils servent aussi quand aucun compte n'est ouvert.

use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::Mutex, time::Duration};
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    App, AppHandle, Emitter, Manager, State, Window, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut};
use tauri_plugin_notification::NotificationExt;

pub const HIDDEN: &str = "--discret";

type Res<T> = Result<T, String>;

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
pub struct Prefs {
    /// Fermer la fenetre laisse Tapis pres de l'horloge
    tray: bool,
    /// Vide : pas de raccourci
    shortcut: String,
    /// HH:MM, vide : pas de rappel
    reminder: String,
    /// Dernier jour ou une entree du jour a ete notee (date seule, aucun montant)
    last_noted: String,
    last_reminded: String,
    tray_explained: bool,
    /// Chercher les nouvelles versions
    updates: bool,
    /// Derniere version annoncee par une notification
    announced: String,
}

impl Default for Prefs {
    fn default() -> Self {
        Self {
            tray: true,
            shortcut: "Ctrl+Alt+N".into(),
            reminder: String::new(),
            last_noted: String::new(),
            last_reminded: String::new(),
            tray_explained: false,
            updates: true,
            announced: String::new(),
        }
    }
}

#[derive(Default)]
pub struct PrefState(Mutex<Prefs>);

#[derive(Serialize)]
pub struct PrefView {
    tray: bool,
    shortcut: String,
    reminder: String,
    autostart: bool,
    updates: bool,
    version: String,
}

fn file(app: &AppHandle) -> Res<PathBuf> {
    Ok(app.path().app_local_data_dir().map_err(|e| e.to_string())?.join("reglages.json"))
}

fn store(app: &AppHandle, p: &Prefs) -> Res<()> {
    let path = file(app)?;
    if let Some(d) = path.parent() {
        fs::create_dir_all(d).map_err(|e| format!("ERR_WRITE {e}"))?;
    }
    let raw = serde_json::to_vec_pretty(p).map_err(|e| e.to_string())?;
    fs::write(path, raw).map_err(|e| format!("ERR_WRITE {e}"))
}

fn change(app: &AppHandle, f: impl FnOnce(&mut Prefs)) -> Res<()> {
    let state = app.state::<PrefState>();
    let mut p = state.0.lock().map_err(|_| "ERR_STATE")?;
    f(&mut p);
    store(app, &p)
}

fn valid_time(t: &str) -> bool {
    t.is_empty() || (t.len() == 5 && chrono::NaiveTime::parse_from_str(t, "%H:%M").is_ok())
}

/// Faut-il envoyer le rappel maintenant ?
fn due(p: &Prefs, today: &str, time: &str) -> bool {
    !p.reminder.is_empty() && time >= p.reminder.as_str() && p.last_noted != today && p.last_reminded != today
}

pub fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn toggle_quick(app: &AppHandle) {
    let Some(w) = app.get_webview_window("quick") else { return };
    if w.is_visible().unwrap_or(false) && w.is_focused().unwrap_or(false) {
        let _ = w.hide();
        return;
    }
    let _ = w.center();
    let _ = w.show();
    let _ = w.set_focus();
    let _ = app.emit_to("quick", "quick:shown", ());
}

fn bind(app: &AppHandle, keys: &str) -> Res<()> {
    let gs = app.global_shortcut();
    let new: Option<Shortcut> = match keys {
        "" => None,
        k => Some(k.parse().map_err(|_| "ERR_SHORTCUT".to_string())?),
    };
    let _ = gs.unregister_all();
    match new {
        Some(s) => gs.register(s).map_err(|_| "ERR_SHORTCUT".to_string()),
        None => Ok(()),
    }
}

#[tauri::command]
pub fn get_prefs(app: AppHandle, state: State<PrefState>) -> Res<PrefView> {
    let p = state.0.lock().map_err(|_| "ERR_STATE")?.clone();
    Ok(PrefView {
        tray: p.tray,
        shortcut: p.shortcut,
        reminder: p.reminder,
        autostart: app.autolaunch().is_enabled().unwrap_or(false),
        updates: p.updates,
        version: app.package_info().version.to_string(),
    })
}

#[tauri::command(async)]
pub fn set_prefs(app: AppHandle, tray: bool, shortcut: String, reminder: String, autostart: bool) -> Res<()> {
    if !valid_time(&reminder) {
        return Err("ERR_TIME".into());
    }
    let old = app.state::<PrefState>().0.lock().map_err(|_| "ERR_STATE")?.shortcut.clone();
    if old != shortcut {
        if let Err(e) = bind(&app, &shortcut) {
            let _ = bind(&app, &old);
            return Err(e);
        }
    }
    let auto = app.autolaunch();
    if auto.is_enabled().unwrap_or(false) != autostart {
        let r = if autostart { auto.enable() } else { auto.disable() };
        r.map_err(|_| "ERR_AUTOSTART".to_string())?;
    }
    change(&app, |p| {
        p.tray = tray;
        p.shortcut = shortcut;
        p.reminder = reminder;
    })
}

#[tauri::command(async)]
pub fn set_updates(app: AppHandle, on: bool) -> Res<()> {
    change(&app, |p| p.updates = on)
}

/// Vrai la premiere fois seulement qu'une version est annoncee
pub fn announce(app: &AppHandle, version: &str) -> bool {
    let mut new = false;
    let saved = change(app, |p| {
        new = p.announced != version;
        p.announced = version.into();
    });
    new && saved.is_ok()
}

#[tauri::command(async)]
pub fn mark_noted(app: AppHandle, date: String) -> Res<()> {
    change(&app, |p| {
        if date > p.last_noted {
            p.last_noted = date;
        }
    })
}

#[tauri::command]
pub fn open_main(app: AppHandle) {
    if let Some(w) = app.get_webview_window("quick") {
        let _ = w.hide();
    }
    show_main(&app);
}

#[tauri::command]
pub fn hide_quick(app: AppHandle) {
    if let Some(w) = app.get_webview_window("quick") {
        let _ = w.hide();
    }
}

pub fn on_window(w: &Window, e: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = e else { return };
    let app = w.app_handle();
    if w.label() == "quick" {
        api.prevent_close();
        let _ = w.hide();
        return;
    }
    let (tray, explained) = match app.state::<PrefState>().0.lock() {
        Ok(p) => (p.tray, p.tray_explained),
        Err(_) => (false, true),
    };
    if !tray {
        app.exit(0);
        return;
    }
    api.prevent_close();
    let _ = w.hide();
    if !explained {
        let _ = app
            .notification()
            .builder()
            .title("Tapis reste ouvert")
            .body("Il est près de l'horloge. Clic droit sur l'icône pour le quitter.")
            .show();
        let _ = change(app, |p| p.tray_explained = true);
    }
}

pub fn setup(app: &mut App) -> Result<(), Box<dyn std::error::Error>> {
    let h = app.handle().clone();
    let prefs: Prefs = file(&h)
        .ok()
        .and_then(|f| fs::read(f).ok())
        .and_then(|raw| serde_json::from_slice(&raw).ok())
        .unwrap_or_default();
    // Raccourci deja pris par une autre appli : Tapis demarre quand meme
    let _ = bind(&h, &prefs.shortcut);
    *app.state::<PrefState>().0.lock().map_err(|_| "ERR_STATE")? = prefs;

    let open = MenuItemBuilder::with_id("open", "Ouvrir Tapis").build(app)?;
    let quick = MenuItemBuilder::with_id("quick", "Saisie rapide").build(app)?;
    let quit = MenuItemBuilder::with_id("quit", "Quitter").build(app)?;
    let menu = MenuBuilder::new(app).items(&[&open, &quick]).separator().item(&quit).build()?;
    let mut tray = TrayIconBuilder::new()
        .tooltip("Tapis")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, e| match e.id().as_ref() {
            "open" => show_main(app),
            "quick" => toggle_quick(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|t, e| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                show_main(t.app_handle());
            }
        });
    if let Some(i) = app.default_window_icon() {
        tray = tray.icon(i.clone());
    }
    tray.build(app)?;

    if !std::env::args().any(|a| a == HIDDEN) {
        show_main(&h);
    }

    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_secs(20));
        remind(&h);
    });
    Ok(())
}

pub fn shortcut_pressed(app: &AppHandle) {
    toggle_quick(app);
}

fn remind(app: &AppHandle) {
    let now = chrono::Local::now();
    let today = now.format("%Y-%m-%d").to_string();
    let Ok(p) = app.state::<PrefState>().0.lock().map(|p| p.clone()) else { return };
    if !due(&p, &today, &now.format("%H:%M").to_string()) {
        return;
    }
    let body = if p.shortcut.is_empty() {
        "Ouvre Tapis pour l'ajouter.".to_string()
    } else {
        format!("{} pour l'ajouter.", p.shortcut)
    };
    let _ = app.notification().builder().title("Rien de noté aujourd'hui").body(body).show();
    let _ = change(app, |p| p.last_reminded = today);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reminder_once_and_only_if_nothing_noted() {
        let mut p = Prefs { reminder: "21:00".into(), ..Default::default() };
        assert!(!due(&p, "2026-12-12", "20:59"));
        assert!(due(&p, "2026-12-12", "21:00"));
        assert!(due(&p, "2026-12-12", "23:10"));
        p.last_noted = "2026-12-12".into();
        assert!(!due(&p, "2026-12-12", "21:00"));
        assert!(due(&p, "2026-12-13", "21:00"));
        p.last_reminded = "2026-12-13".into();
        assert!(!due(&p, "2026-12-13", "21:05"));
        p.reminder.clear();
        assert!(!due(&p, "2026-12-14", "23:00"));
    }

    #[test]
    fn times() {
        assert!(valid_time("") && valid_time("21:30"));
        assert!(!valid_time("9:30") && !valid_time("25:00"));
    }
}
