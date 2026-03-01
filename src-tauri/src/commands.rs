use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use tauri::State;
use zeroize::{Zeroize, Zeroizing};

use crate::vault::{self, VaultData, VaultEntry};

/// Runtime state: holds the decrypted vault data and derived key in locked memory.
pub struct VaultState {
    pub data: VaultData,
    pub key: Zeroizing<[u8; 32]>,
    pub salt: [u8; 16],
}

impl Drop for VaultState {
    fn drop(&mut self) {
        // key is Zeroizing — auto-zeroized on drop
        // data entries implement Drop with zeroize
        self.salt.zeroize();
    }
}

/// Application-wide managed state
pub struct AppState {
    pub vault: Mutex<Option<VaultState>>,
}

/// Metadata about an entry (no password exposed)
#[derive(Debug, Clone, Serialize)]
pub struct EntryMeta {
    pub id: String,
    pub title: String,
    pub username: String,
    pub email: String,
    pub url: Option<String>,
    pub favorite: bool,
    pub trash: bool,
    pub folder_id: Option<String>,
    pub notes: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

/// Full entry details (includes password)
#[derive(Debug, Clone, Serialize)]
pub struct EntryDetail {
    pub id: String,
    pub title: String,
    pub username: String,
    pub email: String,
    pub password: String,
    pub url: Option<String>,
    pub notes: Option<String>,
    pub favorite: bool,
    pub trash: bool,
    pub folder_id: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

/// Input for creating/updating an entry
#[derive(Debug, Deserialize)]
pub struct EntryInput {
    pub title: String,
    pub username: String,
    pub email: String,
    pub password: String,
    pub url: Option<String>,
    pub notes: Option<String>,
    pub favorite: Option<bool>,
    pub folder_id: Option<String>,
    pub created_at: Option<i64>,
}

// ─── Tauri Commands ───────────────────────────────────────────────

/// Check if a vault file already exists.
#[tauri::command]
pub fn check_vault_exists() -> Result<bool, String> {
    let path = vault::default_vault_path()?;
    Ok(path.exists())
}

/// Create a new vault with the given master password (as raw bytes).
#[tauri::command]
pub fn create_vault(password: Vec<u8>, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    if path.exists() {
        return Err("Vault already exists".to_string());
    }

    vault::create_vault(&path, &password)?;

    // Immediately unlock after creation
    let (data, salt) = vault::decrypt_vault(&path, &password)?;
    let key = crate::crypto::derive_key(&password, &salt)?;

    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    *vault_lock = Some(VaultState { data, key, salt });

    Ok(())
}

/// Unlock the vault with the master password.
#[tauri::command]
pub fn unlock_vault(password: Vec<u8>, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    if !path.exists() {
        return Err("No vault found. Create one first.".to_string());
    }

    let (data, salt) = vault::decrypt_vault(&path, &password)?;
    let key = crate::crypto::derive_key(&password, &salt)?;

    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    *vault_lock = Some(VaultState { data, key, salt });

    Ok(())
}

/// Lock the vault — zeroize all in-memory sensitive data.
#[tauri::command]
pub fn lock_vault(state: State<'_, AppState>) -> Result<(), String> {
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    // Drop triggers Zeroize on VaultState
    *vault_lock = None;
    Ok(())
}

/// List all entries (metadata only, no passwords).
#[tauri::command]
pub fn list_entries(state: State<'_, AppState>) -> Result<Vec<EntryMeta>, String> {
    let vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_ref().ok_or("Vault is locked")?;

    Ok(vs.data.entries.iter().map(|e| EntryMeta {
        id: e.id.clone(),
        title: e.title.clone(),
        username: e.username.clone(),
        email: e.email.clone(),
        url: e.url.clone(),
        favorite: e.favorite,
        trash: e.trash,
        folder_id: e.folder_id.clone(),
        notes: e.notes.clone(),
        created_at: e.created_at,
        updated_at: e.updated_at,
    }).collect())
}

/// Get full entry details including password.
#[tauri::command]
pub fn get_entry(id: String, state: State<'_, AppState>) -> Result<EntryDetail, String> {
    let vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_ref().ok_or("Vault is locked")?;

    let entry = vs.data.entries.iter().find(|e| e.id == id)
        .ok_or("Entry not found")?;

    Ok(EntryDetail {
        id: entry.id.clone(),
        title: entry.title.clone(),
        username: entry.username.clone(),
        email: entry.email.clone(),
        password: entry.password.clone(),
        url: entry.url.clone(),
        notes: entry.notes.clone(),
        favorite: entry.favorite,
        trash: entry.trash,
        folder_id: entry.folder_id.clone(),
        created_at: entry.created_at,
        updated_at: entry.updated_at,
    })
}

/// Add a new entry to the vault.
#[tauri::command]
pub fn add_entry(input: EntryInput, state: State<'_, AppState>) -> Result<String, String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| format!("Time error: {}", e))?
        .as_secs() as i64;

    // Use provided created_at or default to current time
    let created_at = input.created_at.unwrap_or(now);

    let id = uuid::Uuid::new_v4().to_string();
    let entry = VaultEntry {
        id: id.clone(),
        title: input.title,
        username: input.username,
        email: input.email,
        password: input.password,
        url: input.url,
        notes: input.notes,
        favorite: input.favorite.unwrap_or(false),
        trash: false,
        folder_id: input.folder_id,
        created_at,
        updated_at: now,
    };

    vs.data.entries.push(entry);
    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;

    Ok(id)
}

/// Update an existing entry.
#[tauri::command]
pub fn update_entry(id: String, input: EntryInput, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let entry = vs.data.entries.iter_mut().find(|e| e.id == id)
        .ok_or("Entry not found")?;

    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|e| format!("Time error: {}", e))?
        .as_secs() as i64;

    entry.title = input.title;
    entry.username = input.username;
    entry.email = input.email;
    entry.password = input.password;
    entry.url = input.url;
    entry.notes = input.notes;
    if let Some(fav) = input.favorite {
        entry.favorite = fav;
    }
    entry.folder_id = input.folder_id;
    if let Some(created_at) = input.created_at {
        entry.created_at = created_at;
    }
    entry.updated_at = now;

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;

    Ok(())
}

/// Delete an entry by ID.
#[tauri::command]
pub fn delete_entry(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let len_before = vs.data.entries.len();
    vs.data.entries.retain(|e| e.id != id);
    if vs.data.entries.len() == len_before {
        return Err("Entry not found".to_string());
    }

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;

    Ok(())
}

/// Generate a random password with the given options.
#[tauri::command]
pub fn generate_password(length: usize, use_uppercase: bool, use_lowercase: bool, use_digits: bool, use_symbols: bool) -> Result<String, String> {
    if length == 0 || length > 128 {
        return Err("Password length must be 1-128".to_string());
    }

    let mut charset = Vec::new();
    if use_lowercase { charset.extend_from_slice(b"abcdefghijklmnopqrstuvwxyz"); }
    if use_uppercase { charset.extend_from_slice(b"ABCDEFGHIJKLMNOPQRSTUVWXYZ"); }
    if use_digits { charset.extend_from_slice(b"0123456789"); }
    if use_symbols { charset.extend_from_slice(b"!@#$%^&*()_+-=[]{}|;:,.<>?"); }

    if charset.is_empty() {
        return Err("At least one character set must be selected".to_string());
    }

    use rand::RngCore;
    let mut rng = rand::rngs::OsRng;
    let mut password = String::with_capacity(length);
    for _ in 0..length {
        let idx = (rng.next_u32() as usize) % charset.len();
        password.push(charset[idx] as char);
    }

    Ok(password)
}

/// Change the master password of the vault.
#[tauri::command]
pub fn change_master_password(new_password: Vec<u8>, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    // Derive new key and salt
    let new_salt = crate::crypto::generate_salt();
    let new_key = crate::crypto::derive_key(&new_password, &new_salt)?;

    // Save with new key and salt
    vault::save_vault(&path, &new_key, &new_salt, &vs.data)?;

    // Update in-memory state
    vs.key = new_key;
    vs.salt = new_salt;

    Ok(())
}

/// Toggle favorite status of an entry
#[tauri::command]
pub fn toggle_favorite(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let entry = vs.data.entries.iter_mut().find(|e| e.id == id).ok_or("Entry not found")?;
    entry.favorite = !entry.favorite;
    
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_secs() as i64;
    entry.updated_at = now;

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(())
}

/// Move an entry to trash
#[tauri::command]
pub fn move_to_trash(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let entry = vs.data.entries.iter_mut().find(|e| e.id == id).ok_or("Entry not found")?;
    entry.trash = true;
    
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_secs() as i64;
    entry.updated_at = now;

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(())
}

/// Restore an entry from trash
#[tauri::command]
pub fn restore_from_trash(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let entry = vs.data.entries.iter_mut().find(|e| e.id == id).ok_or("Entry not found")?;
    entry.trash = false;
    
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_secs() as i64;
    entry.updated_at = now;

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(())
}

/// Empty trash
#[tauri::command]
pub fn empty_trash(state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    vs.data.entries.retain(|e| !e.trash);

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(())
}

use crate::vault::VaultFolder;

/// Get folders
#[tauri::command]
pub fn get_folders(state: State<'_, AppState>) -> Result<Vec<VaultFolder>, String> {
    let vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_ref().ok_or("Vault is locked")?;
    Ok(vs.data.folders.clone())
}

/// Add folder
#[tauri::command]
pub fn add_folder(name: String, state: State<'_, AppState>) -> Result<VaultFolder, String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let id = uuid::Uuid::new_v4().to_string();
    let folder = VaultFolder {
        id: id.clone(),
        name,
        icon: None,
        color: None,
    };
    vs.data.folders.push(folder.clone());

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(folder)
}

/// Update folder
#[tauri::command]
pub fn update_folder(id: String, name: Option<String>, color: Option<String>, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    let folder = vs.data.folders.iter_mut().find(|f| f.id == id).ok_or("Folder not found")?;
    
    if let Some(n) = name {
        folder.name = n;
    }
    if let Some(c) = color {
        if c.is_empty() {
            folder.color = None;
        } else {
            folder.color = Some(c);
        }
    }

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(())
}

/// Delete folder
#[tauri::command]
pub fn delete_folder(id: String, state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    vs.data.folders.retain(|f| f.id != id);
    
    for entry in &mut vs.data.entries {
        if entry.folder_id.as_deref() == Some(id.as_str()) {
            entry.folder_id = None;
        }
    }

    vault::save_vault(&path, &vs.key, &vs.salt, &vs.data)?;
    Ok(())
}

/// Open the folder containing the vault file in the default file manager
#[tauri::command]
pub fn open_vault_folder() -> Result<(), String> {
    let path = vault::default_vault_path()?;
    if let Some(parent) = path.parent() {
        if parent.exists() {
            #[cfg(target_os = "windows")]
            {
                std::process::Command::new("explorer")
                    .arg(parent)
                    .spawn()
                    .map_err(|e| format!("Failed to open folder: {}", e))?;
            }
            #[cfg(target_os = "macos")]
            {
                std::process::Command::new("open")
                    .arg(parent)
                    .spawn()
                    .map_err(|e| format!("Failed to open folder: {}", e))?;
            }
            #[cfg(target_os = "linux")]
            {
                std::process::Command::new("xdg-open")
                    .arg(parent)
                    .spawn()
                    .map_err(|e| format!("Failed to open folder: {}", e))?;
            }
        } else {
            return Err("Folder does not exist".to_string());
        }
    } else {
        return Err("No parent directory".to_string());
    }
    Ok(())
}
