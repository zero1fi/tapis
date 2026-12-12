//! Mises a jour : Tapis regarde la derniere version publiee sur GitHub et l'installe si l'utilisateur dit oui.
//! Le fichier est signe : une version qui ne vient pas de la bonne cle est refusee.

use crate::{desk, Current};
use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_notification::NotificationExt;
use tauri_plugin_updater::{Update, UpdaterExt};

type Res<T> = Result<T, String>;

#[derive(Default)]
pub struct Found(Mutex<Option<Update>>);

#[derive(Serialize)]
pub struct Version {
    version: String,
    notes: String,
}

#[tauri::command]
pub async fn check_update(app: AppHandle, found: State<'_, Found>) -> Res<Option<Version>> {
    let update = app.updater().map_err(|e| format!("ERR_UPDATE {e}"))?.check().await.map_err(|e| format!("ERR_UPDATE {e}"))?;
    let out = update.as_ref().map(|u| Version { version: u.version.clone(), notes: u.body.clone().unwrap_or_default() });
    *found.0.lock().map_err(|_| "ERR_STATE")? = update;
    // Fenetre fermee pres de l'horloge : une notification, une seule fois par version
    let hidden = app.get_webview_window("main").is_some_and(|w| !w.is_visible().unwrap_or(true));
    if let Some(v) = out.as_ref().filter(|v| hidden && desk::announce(&app, &v.version)) {
        let _ = app.notification().builder().title(format!("Tapis {} est sorti", v.version)).body("Ouvre Tapis pour l'installer.").show();
    }
    Ok(out)
}

#[tauri::command]
pub async fn install_update(app: AppHandle, found: State<'_, Found>, current: State<'_, Current>) -> Res<()> {
    let update = found.0.lock().map_err(|_| "ERR_STATE")?.clone().ok_or("ERR_UPDATE")?;
    let (mut got, mut last) = (0u64, 0u64);
    let raw = update
        .download(
            |n, total| {
                got += n as u64;
                let part = total.filter(|t| *t > 0).map_or(0, |t| got * 100 / t);
                if part != last {
                    last = part;
                    let _ = app.emit_to("main", "update:progress", part);
                }
            },
            || {},
        )
        .await
        .map_err(|e| format!("ERR_UPDATE {e}"))?;
    // Attend la fin d'une ecriture en cours : l'installation ferme Tapis tout de suite
    let _session = current.0.lock().map_err(|_| "ERR_STATE")?;
    update.install(raw).map_err(|e| format!("ERR_UPDATE {e}"))
}
