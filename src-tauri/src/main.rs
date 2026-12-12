#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod desk;
mod maj;
mod vault;

use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Serialize;
use std::{path::PathBuf, sync::Mutex};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use vault::Session;

#[derive(Default)]
pub(crate) struct Current(Mutex<Option<Session>>);

#[derive(Serialize)]
struct Opened {
    pseudo: String,
    data: String,
    recovery: Option<String>,
}

type Res<T> = Result<T, String>;

fn dir(app: &AppHandle) -> Res<PathBuf> {
    Ok(app.path().app_local_data_dir().map_err(|e| e.to_string())?.join("comptes"))
}

fn start(state: &State<Current>, s: Session, recovery: Option<String>) -> Res<Opened> {
    let out = Opened { pseudo: s.pseudo().to_string(), data: s.data()?, recovery };
    *state.0.lock().map_err(|_| "ERR_STATE")? = Some(s);
    Ok(out)
}

fn with<T>(state: &State<Current>, f: impl FnOnce(&mut Session) -> Res<T>) -> Res<T> {
    let mut g = state.0.lock().map_err(|_| "ERR_STATE")?;
    f(g.as_mut().ok_or("ERR_LOCKED")?)
}

#[tauri::command(async)]
fn accounts(app: AppHandle) -> Res<Vec<String>> {
    Ok(vault::list(&dir(&app)?))
}

#[tauri::command(async)]
fn create_account(app: AppHandle, state: State<Current>, pseudo: String, password: String, data: String) -> Res<Opened> {
    let (s, key) = vault::create(&dir(&app)?, &pseudo, &password, &data)?;
    start(&state, s, Some(key))
}

#[tauri::command(async)]
fn login(app: AppHandle, state: State<Current>, pseudo: String, password: String) -> Res<Opened> {
    start(&state, vault::login(&dir(&app)?, &pseudo, &password)?, None)
}

#[tauri::command(async)]
fn recover(app: AppHandle, state: State<Current>, pseudo: String, key: String, password: String) -> Res<Opened> {
    let (s, key) = vault::recover(&dir(&app)?, &pseudo, &key, &password)?;
    start(&state, s, Some(key))
}

#[tauri::command(async)]
fn save(state: State<Current>, data: String) -> Res<()> {
    with(&state, |s| s.save(&data))
}

#[tauri::command(async)]
fn change_password(state: State<Current>, old: String, password: String) -> Res<()> {
    with(&state, |s| s.change_password(&old, &password))
}

#[tauri::command(async)]
fn new_recovery_key(state: State<Current>, password: String) -> Res<String> {
    with(&state, |s| {
        s.check(&password)?;
        s.new_key()
    })
}

#[tauri::command(async)]
fn delete_account(state: State<Current>, password: String) -> Res<()> {
    let mut g = state.0.lock().map_err(|_| "ERR_STATE")?;
    g.as_ref().ok_or("ERR_LOCKED")?.check(&password)?;
    g.take().ok_or("ERR_LOCKED")?.delete()
}

#[tauri::command]
fn logout(state: State<Current>) -> Res<()> {
    *state.0.lock().map_err(|_| "ERR_STATE")? = None;
    Ok(())
}

/// Enregistre une image la ou l'utilisateur le choisit. Renvoie false s'il annule.
#[tauri::command(async)]
fn save_image(app: AppHandle, name: String, png: String) -> Res<bool> {
    let raw = STANDARD.decode(png).map_err(|e| e.to_string())?;
    if !raw.starts_with(b"\x89PNG") {
        return Err("ERR_IMAGE".into());
    }
    let Some(path) = app.dialog().file().set_file_name(name).add_filter("Image PNG", &["png"]).blocking_save_file() else {
        return Ok(false);
    };
    let path = path.into_path().map_err(|e| e.to_string())?;
    std::fs::write(path, raw).map_err(|e| format!("ERR_WRITE {e}"))?;
    Ok(true)
}

fn main() {
    tauri::Builder::default()
        // Deux fenetres ouvertes pourraient s'ecraser leurs donnees
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            desk::show_main(app);
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![desk::HIDDEN]),
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _, e| {
                    if e.state() == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        desk::shortcut_pressed(app);
                    }
                })
                .build(),
        )
        .manage(Current::default())
        .manage(desk::PrefState::default())
        .manage(maj::Found::default())
        .setup(|app| desk::setup(app))
        .on_window_event(desk::on_window)
        .invoke_handler(tauri::generate_handler![
            accounts, create_account, login, recover, save,
            change_password, new_recovery_key, delete_account, logout, save_image,
            desk::get_prefs, desk::set_prefs, desk::set_updates, desk::mark_noted, desk::open_main, desk::hide_quick,
            maj::check_update, maj::install_update
        ])
        .run(tauri::generate_context!())
        .expect("erreur au lancement de Tapis");
}
