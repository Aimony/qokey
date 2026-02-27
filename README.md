# qokey

Qokey is a secure, local, encrypted password manager built with **Tauri**, **React**, and **TypeScript**.

It prioritizes your privacy by storing all data locally on your device, heavily encrypted.

## Features

- **Local Storage**: Your passwords never leave your device.
- **Strong Encryption**: Uses XChaCha20-Poly1305 and Argon2id.
- **Master Password**: Everything is locked behind a single master password.
- **Password Generator**: Easily create strong, random passwords.
- **Customizable Entries**: Store usernames, passwords, URLs, and secure notes.
- **Clipboard Management**: Automatically clears copied passwords from the clipboard.
- **Modern UI**: Clean and intuitive interface powered by Ant Design.

## Security Overview

The vault data is stored encrypted on the disk using industry-standard cryptography:

- **Algorithm**: XChaCha20-Poly1305 is used for bulk data encryption.
- **Key Derivation**: Argon2id derives the encryption key from your master password and a 16-byte random salt.
- **In-Memory Security**: The `zeroize` crate is used to securely wipe sensitive data (like plaintext passwords and encryption keys) from memory as soon as they are no longer needed.

### Where is my data?

Your encrypted vault is saved in your local user app data folder:

- **Windows**: `%APPDATA%\qokey\vault.dat`
- **Linux/macOS**: `~/.config/qokey/vault.dat`

_Only someone with your exact master password can unlock this file._

### Why is it safe from cracking?

Qokey uses multi-layered protection to prevent your password from being cracked:

1.  **Anti-Brute Force & Rainbow Tables**:
    - The **Argon2id** algorithm is heavily configured requiring high RAM (`64MB`) and multiple compute iterations per single guess. This completely nullifies attackers using high-concurrency GPU clusters to guess thousands of passwords per second.
    - A random **16-byte Salt** guarantees your key is unique every time. Even if you use a common password, a pre-computed dictionary (Rainbow Table) attack is completely useless against your file.
2.  **Ciphertext Recovery Resistance**: The underlying bulk data encryption uses **XChaCha20-Poly1305** with a 256-bit key length. Poly1305 additionally provides message authentication (MAC), so if the vault file is tampered with by even a single byte, it immediately throws an error and rejects decryption.
3.  **Memory Protection**: To prevent malware from stealing your data while it's unlocked, sensitive fields in RAM (like your plaintext master password and AES keys) are immediately securely zeroized (written over with zeros) right after they are used using the `zeroize` library.

**Note:** The system is virtually unbreakable cryptographically. The ONLY weak link in the entire chain is your master password choice. Ensure your master password is long and not easily guessable (e.g. `Correct-Horse-Battery-Staple-99`).

## Setup & Development

### Prerequisites

- [Node.js](https://nodejs.org/) (Use `pnpm` as the package manager)
- [Rust](https://www.rust-lang.org/tools/install)
- [Tauri Prerequisites](https://tauri.app/v1/guides/getting-started/prerequisites)

### Commands

Install dependencies:

```bash
pnpm install
```

Run the development server natively:

```bash
pnpm tauri dev
```

Build for production:

```bash
pnpm tauri build
```
