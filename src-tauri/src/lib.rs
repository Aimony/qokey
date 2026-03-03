mod crypto;
mod memory;
mod vault;
mod commands;

use commands::AppState;
use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Install panic hook to prevent core dumps with sensitive data
    memory::install_panic_hook();

    tauri::Builder::default()
        .manage(AppState {
            vault: Mutex::new(None),
            unlock_guard: Mutex::new(commands::UnlockGuard::new()),
        })
        .invoke_handler(tauri::generate_handler![
            commands::check_vault_exists,
            commands::create_vault,
            commands::unlock_vault,
            commands::lock_vault,
            commands::list_entries,
            commands::get_entry,
            commands::add_entry,
            commands::update_entry,
            commands::delete_entry,
            commands::generate_password,
            commands::change_master_password,
            commands::toggle_favorite,
            commands::move_to_trash,
            commands::restore_from_trash,
            commands::empty_trash,
            commands::get_folders,
            commands::add_folder,
            commands::update_folder,
            commands::delete_folder,
            commands::open_vault_folder,
            commands::get_unlock_status,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
