# Qokey - AI大模型开发协助指南 (AGENTS.md)

欢迎使用此项目。本文档专为 AI 大语言模型（如 ChatGPT, Claude, Gemini 等）以及新加入的开发者设计，旨在提供关于 **Qokey** 项目的上下文、架构说明以及开发规范，以便高效、准确地进行项目开发及代码修改。

## 1. 项目简介

**Qokey** 是一款安全、本地化、完全由加密保护的密码管理器。它基于 **Tauri (v2)**, **React**, 以及 **TypeScript** 构建。项目的核心理念是强调隐私和安全，所有数据均在用户设备上本地保存并使用高强度的加密算法进行加密。

- **核心特性**：
  - **本地存储**：密码及保险库数据永不离开本地设备。
  - **高强度加密**：结合 `XChaCha20-Poly1305`（用于大量数据加密）与 `Argon2id`（用于密钥派生）。
  - **内存保护**：使用 Rust 的 `zeroize` 库，确保在内存中明文密码及密钥使用后被立即覆写清空。
  - **现代界面**：使用 `Ant Design (antd v6)` 配合 React 构建现代化且干净的 UI。

## 2. 技术栈概览

- **前端 (Frontend)**:
  - React 19 + TypeScript
  - Vite (构建工具)
  - Ant Design (`antd`) 及 `@ant-design/icons` (组件库与图标库)
- **后端 (Backend / Tauri)**:
  - Rust (Edition 2021)
  - Tauri v2 (桌面应用生命周期管理与 IPC)
  - `argon2`, `chacha20poly1305` (密码学核心库)
  - `zeroize` (内存安全擦除)
  - `rmp-serde`, `serde_json`, `serde` (数据序列化)

## 3. 目录与应用结构

项目的基本代码结构如下，在进行文件读写和修改时请重点关注对应目录：

```text
d:/Code_Project/Personal/qokey/
├── src/                      # 前端 React 源码
│   ├── assets/               # 静态资源 (图片等)
│   ├── components/           # 可复用的独立组件 (如 EntryForm, PasswordGenerator, VirtualKeyboard)
│   ├── screens/              # 页面级视图 (如 UnlockScreen 屏幕解锁, VaultScreen 保险库管理)
│   ├── styles/               # 全局及复用样式
│   ├── App.tsx               # 前端应用入口、路由逻辑
│   └── main.tsx              # React Dom 渲染入口
├── src-tauri/                # 后端 Rust 源码 & Tauri 配置
│   ├── src/
│   │   ├── commands.rs       # 暴露给前端调用的 Tauri Commands (IPC 接口)
│   │   ├── crypto.rs         # 提供加解密、密钥派生及 Argon2 相关的核心操作
│   │   ├── memory.rs         # 有关内存安全 wiping (`zeroize`) 的封装实现
│   │   ├── vault.rs          # 本地保险库文件的读写与结构定义
│   │   ├── lib.rs            # Tauri 插件、builder 组装配置
│   │   └── main.rs           # Rust 入口文件
│   ├── tauri.conf.json       # Tauri 的全局环境配置文件 (窗口、策略、打包配置)
│   └── Cargo.toml            # Rust 依赖声明
├── package.json              # Node.js 及前端依赖配置
└── vite.config.ts            # Vite 主构建配置
```

## 4. 核心开发规范与约束

AI Agent 在修改代码时，请**严格遵守**以下规范：

### 4.1. 前端规范 (UI / React)

1. **组件与样式**：
   - 优先使用 **Ant Design (`antd`)** 提供的基础组件（如 Button, Input, List, Form 等）进行页面搭建。
   - UI 风格需保持现代化、简洁和直观（KISS 原则）。
   - 保留原有的 CSS 独立文件（`*.css`）分离组织习惯，或合理利用 Ant Design 的内联 token 配置。
2. **状态管理与 IPC**：
   - 与后端的交互统一依靠 `@tauri-apps/api/core` 下的 `invoke()` 方法实现，命令名称应与 Rust `commands.rs` 一一对应。
   - 避免将前端获取到的密码长时间存储于 React Context 甚至 LocalStorage 中，一切以“即用即毁”或最小暴露期为准则。
3. **语言要求**：
   - 变量命名使用常用的英语单词，采用驼峰命名（CamelCase）。
   - 注释及输出给用户的提示（若不涉及多语言资源）可以遵循项目中既定的中/英习惯。

### 4.2. 后端规范 (Rust / Tauri)

1. **安全性第一 (Security First)**：
   - 这是密码管理器！绝不要把敏感数据（明文密码、AES Key、Master Password）以无保护的方式保存在结构体中。
   - **敏感数据的封装**应充分利用 `zeroize` 提供的 `Zeroize` 派生或相关结构。在离开作用域时必须安全清理（Clear on Drop）。
2. **加解密流程机制**：
   - 任何涉及加密解密的流程，只能使用项目中已引入的 `Argon2id` 或 `XChaCha20-Poly1305` 以及相关封装方法。不要自行发明加密层。
3. **错误处理**：
   - 返回给前端的 Error 需要通过 Result 枚举包裹，并使用 `String` 或序列化后的自定义 Error 进行传递。请保持 `commands.rs` 中返回类型的干净与明确。

## 5. 常用开发指令

大模型在执行相关命令时，可以使用如下开发指令（基于 `pnpm`环境执行）：

- 启动开发环境（附带前端 HMR 及 Rust 重载）：
  `pnpm tauri dev`
- 前端格式化检查：
  `pnpm format`
- 生产环境打包：
  `pnpm tauri build`

## 6. 与 AI 协作的期望态度

- **深思熟虑**：在动手破坏现有模块逻辑之前，请先阅读相关代码（如 `commands.rs` 和 `App.tsx` 的生命周期）。
- **事实至上**：不要臆测接口行为，如果不确定，可以通过 `grep` 或 `view_file` 查找对应类型声明。
- **中文回答**：AI Agent 与 User 之间的交互（思考、实施计划、答复）应当始终使用中文。
- **文档同步**：在修改代码后，请及时更新对应的文档。

