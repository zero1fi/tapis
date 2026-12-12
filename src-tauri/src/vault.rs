//! Coffre chiffre, un fichier par compte.
//!
//! Les donnees sont chiffrees avec une cle aleatoire (DEK). Cette cle est rangee deux fois :
//! une fois fermee par le mot de passe, une fois par la cle de secours.
//! Sans l'un des deux, le fichier est illisible.

use argon2::{Algorithm, Argon2, Params, Version};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use chacha20poly1305::{
    aead::{Aead, Payload},
    KeyInit, XChaCha20Poly1305, XNonce,
};
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
};
use zeroize::{Zeroize, Zeroizing};

const ALPHABET: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const KEY_CHARS: usize = 24;

type Res<T> = Result<T, String>;
pub type Key = Zeroizing<[u8; 32]>;

#[derive(Serialize, Deserialize, Clone)]
struct Sealed {
    nonce: String,
    data: String,
}

#[derive(Serialize, Deserialize, Clone)]
struct Lock {
    salt: String,
    key: Sealed,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct VaultFile {
    v: u8,
    pub pseudo: String,
    password: Lock,
    recovery: Lock,
    content: Sealed,
}

pub struct Session {
    path: PathBuf,
    file: VaultFile,
    dek: Key,
}

fn random<const N: usize>() -> Res<[u8; N]> {
    let mut b = [0u8; N];
    getrandom::fill(&mut b).map_err(|_| "ERR_RANDOM".to_string())?;
    Ok(b)
}

fn derive(secret: &str, salt: &[u8]) -> Res<Key> {
    let params = Params::new(64 * 1024, 3, 1, Some(32)).map_err(|e| e.to_string())?;
    let mut out = Zeroizing::new([0u8; 32]);
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(secret.as_bytes(), salt, out.as_mut())
        .map_err(|e| e.to_string())?;
    Ok(out)
}

fn seal(key: &Key, label: &str, plain: &[u8]) -> Res<Sealed> {
    let nonce = random::<24>()?;
    let data = XChaCha20Poly1305::new(key.as_ref().into())
        .encrypt(XNonce::from_slice(&nonce), Payload { msg: plain, aad: label.as_bytes() })
        .map_err(|_| "ERR_CRYPTO".to_string())?;
    Ok(Sealed { nonce: B64.encode(nonce), data: B64.encode(data) })
}

fn open(key: &Key, label: &str, s: &Sealed) -> Res<Zeroizing<Vec<u8>>> {
    let bad = |_| "ERR_CORRUPT".to_string();
    let nonce = B64.decode(&s.nonce).map_err(bad)?;
    let data = B64.decode(&s.data).map_err(bad)?;
    if nonce.len() != 24 {
        return Err("ERR_CORRUPT".into());
    }
    XChaCha20Poly1305::new(key.as_ref().into())
        .decrypt(XNonce::from_slice(&nonce), Payload { msg: &data, aad: label.as_bytes() })
        .map(Zeroizing::new)
        .map_err(|_| "ERR_SECRET".to_string())
}

fn lock(secret: &str, label: &str, dek: &Key) -> Res<Lock> {
    let salt = random::<16>()?;
    let kek = derive(secret, &salt)?;
    Ok(Lock { salt: B64.encode(salt), key: seal(&kek, label, dek.as_ref())? })
}

fn unlock(secret: &str, label: &str, l: &Lock) -> Res<Key> {
    let salt = B64.decode(&l.salt).map_err(|_| "ERR_CORRUPT".to_string())?;
    let kek = derive(secret, &salt)?;
    let raw = open(&kek, label, &l.key)?;
    let mut dek = Zeroizing::new([0u8; 32]);
    if raw.len() != 32 {
        return Err("ERR_CORRUPT".into());
    }
    dek.copy_from_slice(&raw);
    Ok(dek)
}

/// 24 caracteres (120 bits), sans I, L, O ni U pour eviter les confusions.
fn new_recovery() -> Res<String> {
    let mut b = random::<KEY_CHARS>()?;
    let chars: Vec<u8> = b.iter().map(|x| ALPHABET[(x & 31) as usize]).collect();
    b.zeroize();
    Ok(chars
        .chunks(4)
        .map(|c| String::from_utf8_lossy(c).into_owned())
        .collect::<Vec<_>>()
        .join("-"))
}

fn clean_recovery(s: &str) -> String {
    s.to_uppercase()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| match c {
            'O' => '0',
            'I' | 'L' => '1',
            c => c,
        })
        .collect()
}

fn check_pseudo(p: &str) -> Res<String> {
    let p = p.trim();
    let n = p.chars().count();
    if !(2..=24).contains(&n) || p.chars().any(char::is_control) {
        return Err("ERR_PSEUDO".into());
    }
    Ok(p.to_string())
}

fn check_password(p: &str) -> Res<()> {
    if p.chars().count() < 8 { Err("ERR_WEAK".into()) } else { Ok(()) }
}

/// Nom de fichier en hexadecimal : n'importe quel pseudo donne un nom valide sous Windows.
fn vault_path(dir: &Path, pseudo: &str) -> PathBuf {
    let hex: String = pseudo.trim().to_lowercase().bytes().map(|b| format!("{b:02x}")).collect();
    dir.join(format!("{hex}.tapis"))
}

fn backup_path(path: &Path) -> PathBuf {
    path.with_extension("tapis.bak")
}

fn read(path: &Path) -> Res<VaultFile> {
    let raw = fs::read(path).map_err(|_| "ERR_NOT_FOUND".to_string())?;
    serde_json::from_slice(&raw).map_err(|_| "ERR_CORRUPT".to_string())
}

/// Lit le coffre, ou sa copie de secours si le fichier principal est abime.
fn read_any(path: &Path) -> Res<VaultFile> {
    read(path).or_else(|e| read(&backup_path(path)).map_err(|_| e))
}

/// Ecriture sans risque : fichier temporaire complet, puis remplacement.
fn write(path: &Path, f: &VaultFile, secrets_changed: bool) -> Res<()> {
    let io = |e: std::io::Error| format!("ERR_WRITE {e}");
    let raw = serde_json::to_vec(f).map_err(|e| e.to_string())?;
    if !secrets_changed && read(path).is_ok() {
        fs::copy(path, backup_path(path)).map_err(io)?;
    }
    let tmp = path.with_extension("tapis.tmp");
    let mut h = fs::File::create(&tmp).map_err(io)?;
    h.write_all(&raw).map_err(io)?;
    h.sync_all().map_err(io)?;
    drop(h);
    fs::rename(&tmp, path).map_err(io)?;
    if secrets_changed {
        // L'ancienne copie s'ouvrirait encore avec l'ancien mot de passe
        fs::copy(path, backup_path(path)).map_err(io)?;
    }
    Ok(())
}

pub fn list(dir: &Path) -> Vec<String> {
    let mut out: Vec<String> = fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "tapis"))
        .filter_map(|p| read_any(&p).ok())
        .map(|f| f.pseudo)
        .collect();
    out.sort_by_key(|p| p.to_lowercase());
    out
}

pub fn create(dir: &Path, pseudo: &str, password: &str, data: &str) -> Res<(Session, String)> {
    let pseudo = check_pseudo(pseudo)?;
    check_password(password)?;
    fs::create_dir_all(dir).map_err(|e| format!("ERR_WRITE {e}"))?;
    let path = vault_path(dir, &pseudo);
    if path.exists() {
        return Err("ERR_EXISTS".into());
    }
    let dek = Zeroizing::new(random::<32>()?);
    let recovery = new_recovery()?;
    let file = VaultFile {
        v: 1,
        pseudo,
        password: lock(password, "password", &dek)?,
        recovery: lock(&clean_recovery(&recovery), "recovery", &dek)?,
        content: seal(&dek, "content", data.as_bytes())?,
    };
    write(&path, &file, true)?;
    Ok((Session { path, file, dek }, recovery))
}

pub fn login(dir: &Path, pseudo: &str, password: &str) -> Res<Session> {
    let path = vault_path(dir, pseudo);
    let file = read_any(&path)?;
    let dek = unlock(password, "password", &file.password)?;
    Ok(Session { path, file, dek })
}

/// Ouvre avec la cle de secours et pose un nouveau mot de passe.
/// La cle utilisee ne marche plus apres : une nouvelle est donnee.
pub fn recover(dir: &Path, pseudo: &str, key: &str, new_password: &str) -> Res<(Session, String)> {
    check_password(new_password)?;
    let path = vault_path(dir, pseudo);
    let file = read_any(&path)?;
    let dek = unlock(&clean_recovery(key), "recovery", &file.recovery)?;
    let mut s = Session { path, file, dek };
    s.file.password = lock(new_password, "password", &s.dek)?;
    let recovery = s.new_key()?;
    Ok((s, recovery))
}

impl Session {
    pub fn pseudo(&self) -> &str {
        &self.file.pseudo
    }

    pub fn data(&self) -> Res<String> {
        let raw = open(&self.dek, "content", &self.file.content)
            .map_err(|_| "ERR_CORRUPT".to_string())?;
        String::from_utf8(raw.to_vec()).map_err(|_| "ERR_CORRUPT".into())
    }

    pub fn save(&mut self, data: &str) -> Res<()> {
        self.file.content = seal(&self.dek, "content", data.as_bytes())?;
        write(&self.path, &self.file, false)
    }

    pub fn check(&self, password: &str) -> Res<()> {
        unlock(password, "password", &self.file.password).map(|_| ())
    }

    pub fn change_password(&mut self, old: &str, new: &str) -> Res<()> {
        self.check(old)?;
        check_password(new)?;
        self.file.password = lock(new, "password", &self.dek)?;
        write(&self.path, &self.file, true)
    }

    pub fn new_key(&mut self) -> Res<String> {
        let recovery = new_recovery()?;
        self.file.recovery = lock(&clean_recovery(&recovery), "recovery", &self.dek)?;
        write(&self.path, &self.file, true)?;
        Ok(recovery)
    }

    pub fn delete(self) -> Res<()> {
        let _ = fs::remove_file(backup_path(&self.path));
        fs::remove_file(&self.path).map_err(|e| format!("ERR_WRITE {e}"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dir(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("tapis-test-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        d
    }

    #[test]
    fn create_save_login() {
        let d = dir("login");
        let (mut s, _) = create(&d, "Zéro / 1", "motdepasse", "{}").unwrap();
        s.save("{\"secret\":42}").unwrap();
        assert_eq!(list(&d), vec!["Zéro / 1"]);
        assert_eq!(login(&d, "zéro / 1", "motdepasse").unwrap().data().unwrap(), "{\"secret\":42}");
        assert_eq!(login(&d, "Zéro / 1", "mauvais").err().unwrap(), "ERR_SECRET");
        assert_eq!(create(&d, "ZÉRO / 1", "motdepasse", "{}").err().unwrap(), "ERR_EXISTS");
        assert!(!fs::read_to_string(&s.path).unwrap().contains("secret\\\""));
        s.delete().unwrap();
        assert!(list(&d).is_empty());
    }

    #[test]
    fn recovery_resets_password_and_rotates_key() {
        let d = dir("recover");
        let (_, key) = create(&d, "zero", "ancien-mdp", "{\"a\":1}").unwrap();
        assert_eq!(key.len(), 29);
        let typed = key.to_lowercase().replace('-', " ");
        let (s, key2) = recover(&d, "zero", &typed, "nouveau-mdp").unwrap();
        assert_eq!(s.data().unwrap(), "{\"a\":1}");
        assert!(login(&d, "zero", "ancien-mdp").is_err());
        assert!(login(&d, "zero", "nouveau-mdp").is_ok());
        assert!(recover(&d, "zero", &key, "encore-un-mdp").is_err());
        assert!(recover(&d, "zero", &key2, "encore-un-mdp").is_ok());
    }

    #[test]
    fn damaged_file_falls_back_to_backup_without_old_password() {
        let d = dir("backup");
        let (mut s, _) = create(&d, "zero", "ancien-mdp", "{\"n\":0}").unwrap();
        s.change_password("ancien-mdp", "nouveau-mdp").unwrap();
        s.save("{\"n\":1}").unwrap();
        s.save("{\"n\":2}").unwrap();
        fs::write(&s.path, b"abime").unwrap();
        assert!(login(&d, "zero", "ancien-mdp").is_err());
        assert_eq!(login(&d, "zero", "nouveau-mdp").unwrap().data().unwrap(), "{\"n\":1}");
    }
}
