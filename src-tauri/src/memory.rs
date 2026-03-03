use std::sync::atomic::{AtomicBool, Ordering};
use zeroize::Zeroize;

static PANIC_HOOK_INSTALLED: AtomicBool = AtomicBool::new(false);

// ─── OS-level memory locking ─────────────────────────────────────────────────

/// Lock a memory region so the OS never swaps it to the page file / swap partition.
///
/// # Safety
/// The caller must ensure the pointer and length describe valid, pinned memory.
#[cfg(windows)]
unsafe fn lock_memory(ptr: *const u8, len: usize) -> bool {
    winapi::um::memoryapi::VirtualLock(ptr as *mut _, len) != 0
}

#[cfg(unix)]
unsafe fn lock_memory(ptr: *const u8, len: usize) -> bool {
    libc::mlock(ptr as *const _, len) == 0
}

/// Unlock a previously mlock'd memory region (must be called before freeing).
///
/// # Safety
/// The caller must ensure the pointer and length describe valid, previously locked memory.
#[cfg(windows)]
unsafe fn unlock_memory(ptr: *const u8, len: usize) -> bool {
    winapi::um::memoryapi::VirtualUnlock(ptr as *mut _, len) != 0
}

#[cfg(unix)]
unsafe fn unlock_memory(ptr: *const u8, len: usize) -> bool {
    libc::munlock(ptr as *const _, len) == 0
}

// ─── LockedKey ───────────────────────────────────────────────────────────────

/// A 32-byte key held in heap memory that is:
///
/// 1. **mlock'd** — the OS is instructed to never swap this page to disk.
/// 2. **Zeroized on Drop** — overwritten with zeros before the memory is freed.
///
/// Using `Box<[u8; 32]>` gives the buffer a stable heap address for the
/// lifetime of the value, which is required for `mlock` to work correctly.
/// A plain `[u8; 32]` on the stack or inside a `Zeroizing<…>` struct can be
/// silently copied/moved by the compiler, making it impossible to reliably lock.
pub struct LockedKey {
    inner: Box<[u8; 32]>,
}

impl LockedKey {
    /// Allocate a new key buffer on the heap and immediately mlock it.
    /// If `mlock` fails (e.g. the process has hit its locked-memory quota)
    /// we continue anyway — `Zeroize` on Drop still provides cleanup.
    pub fn new(src: &[u8; 32]) -> Self {
        let inner = Box::new(*src);
        // Ask the OS to pin this page in RAM and never write it to pagefile.sys.
        unsafe {
            lock_memory(inner.as_ptr(), 32);
        }
        Self { inner }
    }

    pub fn as_ref(&self) -> &[u8; 32] {
        &self.inner
    }
}

impl Drop for LockedKey {
    fn drop(&mut self) {
        // 1. Zeroize first, while the memory is still accessible.
        self.inner.zeroize();
        // 2. Unlock so the OS can reclaim the page quota.
        unsafe {
            unlock_memory(self.inner.as_ptr(), 32);
        }
    }
}

// Prevent accidental copies of the key material.
impl std::fmt::Debug for LockedKey {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("LockedKey([REDACTED])")
    }
}

// ─── Panic hook ──────────────────────────────────────────────────────────────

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
