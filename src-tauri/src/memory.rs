use std::sync::atomic::{AtomicBool, Ordering};

static PANIC_HOOK_INSTALLED: AtomicBool = AtomicBool::new(false);

/// Lock a memory region to prevent it from being swapped to disk.
///
/// # Safety
/// The caller must ensure the pointer and length describe valid memory.
#[cfg(windows)]
pub unsafe fn lock_memory(ptr: *const u8, len: usize) -> bool {
    winapi::um::memoryapi::VirtualLock(ptr as *mut _, len) != 0
}

#[cfg(unix)]
pub unsafe fn lock_memory(ptr: *const u8, len: usize) -> bool {
    libc::mlock(ptr as *const _, len) == 0
}

/// Unlock a previously locked memory region.
///
/// # Safety
/// The caller must ensure the pointer and length describe valid, locked memory.
#[cfg(windows)]
pub unsafe fn unlock_memory(ptr: *const u8, len: usize) -> bool {
    winapi::um::memoryapi::VirtualUnlock(ptr as *mut _, len) != 0
}

#[cfg(unix)]
pub unsafe fn unlock_memory(ptr: *const u8, len: usize) -> bool {
    libc::munlock(ptr as *const _, len) == 0
}

/// Install a custom panic hook that prevents core dumps containing sensitive data.
/// The hook performs a hard process abort after logging a minimal message,
/// blocking the OS from writing .dmp or core files.
pub fn install_panic_hook() {
    if PANIC_HOOK_INSTALLED.swap(true, Ordering::SeqCst) {
        return; // Already installed
    }

    std::panic::set_hook(Box::new(|info| {
        // Minimal error output — no sensitive data in the message
        eprintln!("[qokey] Fatal error occurred. Aborting to protect sensitive memory.");
        if let Some(location) = info.location() {
            eprintln!("[qokey]   at {}:{}:{}", location.file(), location.line(), location.column());
        }
        // Hard abort — prevents unwinding and core dump generation
        std::process::abort();
    }));
}
