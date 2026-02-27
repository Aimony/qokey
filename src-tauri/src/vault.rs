use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use zeroize::Zeroize;

use crate::crypto;

/// Magic bytes identifying a valid vault file: "VLT1"
const MAGIC: [u8; 4] = [0x56, 0x4C, 0x54, 0x31];
/// Header size: 4 (magic) + 16 (salt) + 24 (nonce) = 44 bytes
const HEADER_SIZE: usize = 44;

/// Vault file header (plaintext, 44 bytes)
#[derive(Debug, Clone)]
pub struct VaultHeader {
    pub salt: [u8; 16],
    pub nonce: [u8; 24],
}

/// A single credential entry stored in the vault
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultEntry {
    pub id: String,
    pub title: String,
    pub username: String,
    pub password: String,
    pub url: Option<String>,
    pub notes: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    #[serde(default)]
    pub favorite: bool,
    #[serde(default)]
    pub trash: bool,
    #[serde(default)]
    pub folder_id: Option<String>,
    // 追加到末尾，兼容旧版本文件（第一次生成的不受影响）
    #[serde(default)]
    pub email: String,
}

impl Drop for VaultEntry {
    fn drop(&mut self) {
        self.password.zeroize();
        self.username.zeroize();
        self.email.zeroize();
    }
}

/// A custom folder in the vault
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultFolder {
    pub id: String,
    pub name: String,
    pub icon: Option<String>,
    #[serde(default)]
    pub color: Option<String>,
}

/// The decrypted vault data held in memory
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultData {
    pub entries: Vec<VaultEntry>,
    #[serde(default = "default_folders")]
    pub folders: Vec<VaultFolder>,
}

fn default_folders() -> Vec<VaultFolder> {
    vec![
        VaultFolder { id: "work".to_string(), name: "Work".to_string(), icon: None, color: None },
        VaultFolder { id: "personal".to_string(), name: "Personal".to_string(), icon: None, color: None },
        VaultFolder { id: "finance".to_string(), name: "Finance".to_string(), icon: None, color: None },
    ]
}

impl Drop for VaultData {
    fn drop(&mut self) {
        // Each entry's Drop will zeroize sensitive fields
    }
}

impl VaultData {
    pub fn new() -> Self {
        Self {
            entries: Vec::new(),
            folders: vec![
                VaultFolder { id: "work".to_string(), name: "Work".to_string(), icon: None, color: None },
                VaultFolder { id: "personal".to_string(), name: "Personal".to_string(), icon: None, color: None },
                VaultFolder { id: "finance".to_string(), name: "Finance".to_string(), icon: None, color: None },
            ],
        }
    }
}

/// Read only the vault header from a file.
pub fn read_header(path: &Path) -> Result<VaultHeader, String> {
    let mut file = fs::File::open(path)
        .map_err(|e| format!("Failed to open vault file: {}", e))?;

    let mut header_buf = [0u8; HEADER_SIZE];
    file.read_exact(&mut header_buf)
        .map_err(|e| format!("Failed to read vault header: {}", e))?;

    // Validate magic bytes
    if header_buf[0..4] != MAGIC {
        return Err("Invalid vault file: magic bytes mismatch".to_string());
    }

    let mut salt = [0u8; 16];
    let mut nonce = [0u8; 24];
    salt.copy_from_slice(&header_buf[4..20]);
    nonce.copy_from_slice(&header_buf[20..44]);

    Ok(VaultHeader { salt, nonce })
}

/// Read the ciphertext body (everything after the header).
pub fn read_body(path: &Path) -> Result<Vec<u8>, String> {
    let data = fs::read(path)
        .map_err(|e| format!("Failed to read vault file: {}", e))?;

    if data.len() < HEADER_SIZE {
        return Err("Vault file too small".to_string());
    }

    Ok(data[HEADER_SIZE..].to_vec())
}

/// Create a brand new vault file with an empty entry list.
pub fn create_vault(path: &Path, password: &[u8]) -> Result<(), String> {
    let salt = crypto::generate_salt();
    let key = crypto::derive_key(password, &salt)?;

    let vault_data = VaultData::new();
    let plaintext = rmp_serde::to_vec(&vault_data)
        .map_err(|e| format!("Serialization error: {}", e))?;

    let (ciphertext, nonce) = crypto::encrypt(&key, &plaintext)?;

    write_vault_atomic(path, &salt, &nonce, &ciphertext)
}

/// Decrypt and deserialize the vault contents.
pub fn decrypt_vault(path: &Path, password: &[u8]) -> Result<(VaultData, [u8; 16]), String> {
    let header = read_header(path)?;
    let body = read_body(path)?;

    let key = crypto::derive_key(password, &header.salt)?;
    let plaintext = crypto::decrypt(&key, &header.nonce, &body)?;

    let vault_data: VaultData = rmp_serde::from_slice(&plaintext)
        .map_err(|e| format!("Deserialization error: {}", e))?;

    Ok((vault_data, header.salt))
}

/// Encrypt and save vault data to disk using atomic write.
pub fn save_vault(path: &Path, password_key: &[u8; 32], salt: &[u8; 16], data: &VaultData) -> Result<(), String> {
    let plaintext = rmp_serde::to_vec(data)
        .map_err(|e| format!("Serialization error: {}", e))?;

    let (ciphertext, nonce) = crypto::encrypt(password_key, &plaintext)?;

    write_vault_atomic(path, salt, &nonce, &ciphertext)
}

/// Atomic write: write to .tmp, then rename over the original.
fn write_vault_atomic(path: &Path, salt: &[u8; 16], nonce: &[u8; 24], ciphertext: &[u8]) -> Result<(), String> {
    let tmp_path = path.with_extension("dat.tmp");

    // Ensure parent directory exists
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create vault directory: {}", e))?;
    }

    // Write to temporary file
    let mut file = fs::File::create(&tmp_path)
        .map_err(|e| format!("Failed to create temp file: {}", e))?;

    file.write_all(&MAGIC)
        .map_err(|e| format!("Write error: {}", e))?;
    file.write_all(salt)
        .map_err(|e| format!("Write error: {}", e))?;
    file.write_all(nonce)
        .map_err(|e| format!("Write error: {}", e))?;
    file.write_all(ciphertext)
        .map_err(|e| format!("Write error: {}", e))?;
    file.flush()
        .map_err(|e| format!("Flush error: {}", e))?;
    // Ensure all data is on disk
    file.sync_all()
        .map_err(|e| format!("Sync error: {}", e))?;

    // Atomic rename
    fs::rename(&tmp_path, path)
        .map_err(|e| format!("Atomic rename failed: {}", e))?;

    Ok(())
}

/// Get the default vault file path in the OS app data directory.
pub fn default_vault_path() -> Result<PathBuf, String> {
    let data_dir = dirs_or_fallback()?;
    Ok(data_dir.join("vault.dat"))
}

/// Resolve the app data directory. Uses %APPDATA% on Windows, XDG on Linux, etc.
fn dirs_or_fallback() -> Result<PathBuf, String> {
    // Use a simple cross-platform approach
    #[cfg(windows)]
    {
        if let Ok(appdata) = std::env::var("APPDATA") {
            return Ok(PathBuf::from(appdata).join("qokey"));
        }
    }
    #[cfg(unix)]
    {
        if let Ok(home) = std::env::var("HOME") {
            return Ok(PathBuf::from(home).join(".config").join("qokey"));
        }
    }
    // Fallback: use current directory
    Ok(PathBuf::from(".").join("qokey_data"))
}
