use std::sync::Mutex;
use std::time::{Duration, Instant};
use serde::{Deserialize, Serialize};
use serde_json;
use tauri::State;
use zeroize::Zeroize;

use crate::memory::LockedKey;
use crate::vault::{self, VaultData, VaultEntry};

// ─── Unlock Rate Limiter ──────────────────────────────────────────

/// 分级冻结时长：(最小失败次数, 冻结秒数)
const FREEZE_TIERS: &[(u32, u64)] = &[
    (10, 3600),  // 10+ 次失败 → 冻结 1 小时
    (8,  300),   // 8-9 次失败 → 冻结 5 分钟
    (5,  30),    // 5-7 次失败 → 冻结 30 秒
];

const MAX_ATTEMPTS: u32 = 10;

pub struct UnlockGuard {
    pub failed_attempts: u32,
    pub locked_until: Option<Instant>,
}

impl UnlockGuard {
    pub fn new() -> Self {
        Self { failed_attempts: 0, locked_until: None }
    }

    /// 检查是否仍处于冻结期。返回 Some(剩余秒数) 或 None。
    pub fn frozen_secs_remaining(&self) -> Option<u64> {
        if let Some(until) = self.locked_until {
            if until > Instant::now() {
                let rem = until.duration_since(Instant::now()).as_secs() + 1;
                return Some(rem);
            }
        }
        None
    }

    /// 记录一次失败，按分级策略设置冻结时间。
    pub fn record_failure(&mut self) {
        self.failed_attempts += 1;
        let n = self.failed_attempts;
        for &(min_fails, freeze_secs) in FREEZE_TIERS {
            if n >= min_fails {
                self.locked_until = Some(Instant::now() + Duration::from_secs(freeze_secs));
                break;
            }
        }
    }

    /// 成功后重置所有计数。
    pub fn reset(&mut self) {
        self.failed_attempts = 0;
        self.locked_until = None;
    }

    /// 剩余可尝试次数（达到上限后 UI 可给予更强提示）
    pub fn attempts_remaining(&self) -> u32 {
        MAX_ATTEMPTS.saturating_sub(self.failed_attempts)
    }
}

/// Runtime state: holds the decrypted vault data and derived key in locked memory.
pub struct VaultState {
    pub data: VaultData,
    /// Main key held in mlock'd heap memory — never swapped to disk.
    pub key: LockedKey,
    pub salt: [u8; 16],
}

impl Drop for VaultState {
    fn drop(&mut self) {
        // LockedKey handles zeroize + munlock on drop automatically.
        // data entries implement Drop with zeroize.
        self.salt.zeroize();
    }
}

/// Application-wide managed state
pub struct AppState {
    pub vault: Mutex<Option<VaultState>>,
    pub unlock_guard: Mutex<UnlockGuard>,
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
    let raw_key = crate::crypto::derive_key(&password, &salt)?;
    let key = LockedKey::new(&raw_key);

    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    *vault_lock = Some(VaultState { data, key, salt });

    Ok(())
}

/// Unlock the vault with the master password.
#[tauri::command]
pub fn unlock_vault(password: Vec<u8>, state: State<'_, AppState>) -> Result<(), String> {
    // ── 限流检查 ───────────────────────────────────────────────────
    let guard = state.unlock_guard.lock().map_err(|e| format!("Lock error: {}", e))?;

    if let Some(secs) = guard.frozen_secs_remaining() {
        return Err(format!("frozen:{}", secs));
    }
    // 释放 guard 锁，避免持锁期间执行耗时的 Argon2 运算
    drop(guard);

    // ── 真正的解密逻辑 ───────────────────────────────────────────
    let path = vault::default_vault_path()?;
    if !path.exists() {
        return Err("No vault found. Create one first.".to_string());
    }

    let result = vault::decrypt_vault(&path, &password);

    // 重新获取 guard，根据解密结果更新状态
    let mut guard = state.unlock_guard.lock().map_err(|e| format!("Lock error: {}", e))?;

    match result {
        Ok((data, salt)) => {
            let raw_key = crate::crypto::derive_key(&password, &salt)
                .map_err(|e| { guard.record_failure(); e })?;
            let key = LockedKey::new(&raw_key);
            guard.reset();
            drop(guard);

            let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
            *vault_lock = Some(VaultState { data, key, salt });
            Ok(())
        }
        Err(e) => {
            guard.record_failure();
            // 记录失败后检查是否刚刚触发冻结
            if let Some(secs) = guard.frozen_secs_remaining() {
                Err(format!("frozen:{}", secs))
            } else {
                Err(e)
            }
        }
    }
}

/// 查询当前解锁限流状态（供前端初始化时同步）。
#[tauri::command]
pub fn get_unlock_status(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    let guard = state.unlock_guard.lock().map_err(|e| format!("Lock error: {}", e))?;
    let frozen_secs = guard.frozen_secs_remaining().unwrap_or(0);
    Ok(serde_json::json!({
        "failed_attempts": guard.failed_attempts,
        "attempts_remaining": guard.attempts_remaining(),
        "frozen_secs": frozen_secs,
        "max_attempts": MAX_ATTEMPTS,
    }))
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
    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;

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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;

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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;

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
    let raw_key = crate::crypto::derive_key(&new_password, &new_salt)?;
    let new_key = LockedKey::new(&raw_key);

    // Save with new key and salt
    vault::save_vault(&path, new_key.as_ref(), &new_salt, &vs.data)?;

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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
    Ok(())
}

/// Empty trash
#[tauri::command]
pub fn empty_trash(state: State<'_, AppState>) -> Result<(), String> {
    let path = vault::default_vault_path()?;
    let mut vault_lock = state.vault.lock().map_err(|e| format!("Lock error: {}", e))?;
    let vs = vault_lock.as_mut().ok_or("Vault is locked")?;

    vs.data.entries.retain(|e| !e.trash);

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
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

    vault::save_vault(&path, vs.key.as_ref(), &vs.salt, &vs.data)?;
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
