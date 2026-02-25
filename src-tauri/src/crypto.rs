use argon2::{Argon2, Algorithm, Version, Params};
use chacha20poly1305::{
    XChaCha20Poly1305, XNonce,
    aead::{Aead, KeyInit},
};
use rand::RngCore;
use zeroize::Zeroizing;

/// Argon2id parameters per spec: m=65536 KiB, t=3 iterations, p=4 parallelism
const ARGON2_M_COST: u32 = 65536;
const ARGON2_T_COST: u32 = 3;
const ARGON2_P_COST: u32 = 4;
const KEY_LEN: usize = 32;

/// Derive a 256-bit key from password + salt using Argon2id.
pub fn derive_key(password: &[u8], salt: &[u8]) -> Result<Zeroizing<[u8; KEY_LEN]>, String> {
    let params = Params::new(ARGON2_M_COST, ARGON2_T_COST, ARGON2_P_COST, Some(KEY_LEN))
        .map_err(|e| format!("Argon2 params error: {}", e))?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);

    let mut key = Zeroizing::new([0u8; KEY_LEN]);
    argon2
        .hash_password_into(password, salt, key.as_mut())
        .map_err(|e| format!("Argon2 KDF error: {}", e))?;
    Ok(key)
}

/// Encrypt plaintext with XChaCha20-Poly1305. Returns (ciphertext_with_tag, nonce).
pub fn encrypt(key: &[u8; KEY_LEN], plaintext: &[u8]) -> Result<(Vec<u8>, [u8; 24]), String> {
    let nonce_bytes = generate_nonce();
    let nonce = XNonce::from_slice(&nonce_bytes);
    let cipher = XChaCha20Poly1305::new(key.into());
    let ciphertext = cipher
        .encrypt(nonce, plaintext)
        .map_err(|e| format!("Encryption error: {}", e))?;
    Ok((ciphertext, nonce_bytes))
}

/// Decrypt ciphertext with XChaCha20-Poly1305. Verifies Poly1305 MAC.
pub fn decrypt(key: &[u8; KEY_LEN], nonce: &[u8; 24], ciphertext: &[u8]) -> Result<Vec<u8>, String> {
    let xnonce = XNonce::from_slice(nonce);
    let cipher = XChaCha20Poly1305::new(key.into());
    cipher
        .decrypt(xnonce, ciphertext)
        .map_err(|_| "Decryption failed: invalid password or corrupted vault".to_string())
}

/// Generate a cryptographically secure random 16-byte salt.
pub fn generate_salt() -> [u8; 16] {
    let mut salt = [0u8; 16];
    rand::rngs::OsRng.fill_bytes(&mut salt);
    salt
}

/// Generate a cryptographically secure random 24-byte nonce.
pub fn generate_nonce() -> [u8; 24] {
    let mut nonce = [0u8; 24];
    rand::rngs::OsRng.fill_bytes(&mut nonce);
    nonce
}
