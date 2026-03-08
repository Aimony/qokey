# <p align="center">Qokey</p>

<p align="center">
  <strong>Security, Privacy, and Elegance — All in One Local Vault.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.1.0-blue.svg?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/license-MIT-green.svg?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/Tauri-v2-orange.svg?style=flat-square&logo=tauri" alt="Tauri" />
  <img src="https://img.shields.io/badge/React-v19-blue.svg?style=flat-square&logo=react" alt="React" />
</p>

---

**Qokey** is a next-generation, local-first password manager designed with a "security-by-default" philosophy. Built using **Tauri v2**, **React 19**, and **Rust**, it combines military-grade encryption with a premium, glassmorphism-inspired user interface.

## ✨ Visual Preview

<p align="center">
  <img src="assets/screenshots/preview.png" alt="Qokey Preview" width="800" style="border-radius: 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.3);" />
</p>

## 🚀 Key Features

### 🔐 Uncompromising Security
- **Zero-Trust Local Storage**: Your vault never leaves your machine. No cloud, no third-party servers, no leaks.
- **Advanced Encryption**: Leverages **XChaCha20-Poly1305** for authenticated encryption and **Argon2id** for industry-leading key derivation.
- **Memory Hardening**: Powered by Rust's `zeroize` to ensure sensitive data is wiped from RAM immediately after use.

### 🎨 Premium User Experience
- **Glassmorphism UI**: A stunning, modern interface built with **Ant Design 6**, featuring deep gradients and subtle micro-interactions.
- **Interactive Vault Graph**: Visualize your digital life with a D3-powered relationship graph of your accounts.
- **Smart Virtual Keyboard**: A built-in security keyboard to thwart hardware keyloggers while maintaining ease of use.
- **Multi-Language Support**: Seamlessly switch between **English** and **Chinese** (Localization-ready).

### 🛠️ Utility & Productivity
- **Intelligent Generator**: Create cryptographically strong passwords on the fly.
- **Auto-Clear Clipboard**: Configurable timer to purge sensitive data from your clipboard.
- **Flexible Entries**: Manage passwords, secure notes, URLs, and custom tags with ease.

## 🛡️ Security Architecture

Qokey employs a multi-layered security model to protect your data at rest and in transit (within your system memory).

### Encryption Flow

```mermaid
graph TD
    A[Master Password] --> B{Argon2id KDF}
    S[16-byte Random Salt] --> B
    B --> K[256-bit Encryption Key]
    D[Plaintext Vault Data] --> E[XChaCha20-Poly1305]
    K --> E
    E --> F[Encrypted .dat File]
    F --> G[Disk Storage]
    
    subgraph RAM Protection
    K -.-> Z[Zeroize / Memory Wipe]
    end
```

### Key Technical Specs
| Component | Implementation | Why? |
| :--- | :--- | :--- |
| **Bulk Encryption** | XChaCha20-Poly1305 | Modern, fast, and provides built-in authentication (MAC). |
| **Key Derivation** | Argon2id | Best-in-class resistance against GPU/ASIC brute-force attacks. |
| **Memory Safe** | Rust (Zeroize) | Prevents "Cold Boot" attacks and RAM scraping. |
| **Backend** | Tauri v2 | Minimal attack surface compared to standard Electron apps. |

## 🛠️ Development Setup

### Prerequisites
- **Node.js**: (v18+) with `pnpm`
- **Rust**: Latest stable version
- **System Dependencies**: See [Tauri Prerequisites](https://tauri.app/v2/guides/getting-started/prerequisites/)

### Getting Started

1. **Clone & Install**
   ```bash
   git clone https://github.com/Aimony/qokey.git
   cd qokey
   pnpm install
   ```

2. **Run Development Mode**
   ```bash
   pnpm tauri dev
   ```

3. **Production Build**
   ```bash
   pnpm tauri build
   ```

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Made with ❤️ for Privacy.
</p>
