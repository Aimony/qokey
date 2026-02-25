import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import './UnlockScreen.css';

interface UnlockScreenProps {
    vaultExists: boolean;
    onUnlocked: () => void;
}

export function UnlockScreen({ vaultExists, onUnlocked }: UnlockScreenProps) {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [confirmMode, setConfirmMode] = useState(false);
    const [firstPassword, setFirstPassword] = useState<Uint8Array | null>(null);

    const handleSubmit = async (passwordBytes: Uint8Array) => {
        setError('');
        setLoading(true);

        try {
            if (!vaultExists) {
                // Creating new vault — need confirmation
                if (!confirmMode) {
                    setFirstPassword(passwordBytes);
                    setConfirmMode(true);
                    setLoading(false);
                    return;
                }

                // Compare with first password
                if (!firstPassword || firstPassword.length !== passwordBytes.length ||
                    !firstPassword.every((v, i) => v === passwordBytes[i])) {
                    setError('Passwords do not match. Try again.');
                    setConfirmMode(false);
                    setFirstPassword(null);
                    // Zeroize
                    crypto.getRandomValues(passwordBytes);
                    if (firstPassword) crypto.getRandomValues(firstPassword);
                    setLoading(false);
                    return;
                }

                // Create vault
                await invoke('create_vault', { password: Array.from(passwordBytes) });
                // Zeroize both
                crypto.getRandomValues(passwordBytes);
                crypto.getRandomValues(firstPassword);
                setFirstPassword(null);
            } else {
                // Unlock existing vault
                await invoke('unlock_vault', { password: Array.from(passwordBytes) });
                // Zeroize
                crypto.getRandomValues(passwordBytes);
            }
            onUnlocked();
        } catch (e: any) {
            // Zeroize on error
            crypto.getRandomValues(passwordBytes);
            if (firstPassword) crypto.getRandomValues(firstPassword);

            if (typeof e === 'string' && e.includes('invalid password')) {
                setError('Incorrect master password');
            } else {
                setError(typeof e === 'string' ? e : e.message || 'An error occurred');
            }
            setConfirmMode(false);
            setFirstPassword(null);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelConfirm = () => {
        setConfirmMode(false);
        if (firstPassword) {
            crypto.getRandomValues(firstPassword);
            setFirstPassword(null);
        }
    };

    return (
        <div className="unlock-screen">
            <div className="unlock-content animate-slide-up">
                {/* Logo & Branding */}
                <div className="unlock-brand">
                    <div className="unlock-icon">
                        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                            <rect x="8" y="20" width="32" height="24" rx="4" stroke="currentColor" strokeWidth="2.5" fill="none" />
                            <path d="M16 20V14a8 8 0 0 1 16 0v6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                            <circle cx="24" cy="32" r="3" fill="currentColor" />
                            <line x1="24" y1="35" x2="24" y2="39" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                        </svg>
                    </div>
                    <h1 className="unlock-title">qokey</h1>
                    <p className="unlock-subtitle">
                        {!vaultExists
                            ? (confirmMode ? 'Confirm your master password' : 'Create your master password')
                            : 'Enter your master password'}
                    </p>
                </div>

                {/* Error */}
                {error && (
                    <div className="unlock-error animate-fade-in">
                        <span className="unlock-error-icon">⚠</span>
                        {error}
                    </div>
                )}

                {/* Loading overlay */}
                {loading && (
                    <div className="unlock-loading">
                        <div className="unlock-spinner" />
                        <span>Deriving key…</span>
                    </div>
                )}

                {/* Virtual Keyboard */}
                {!loading && (
                    <VirtualKeyboard
                        onSubmit={handleSubmit}
                        onCancel={confirmMode ? handleCancelConfirm : undefined}
                        submitLabel={
                            !vaultExists
                                ? (confirmMode ? 'Confirm & Create' : 'Set Password')
                                : 'Unlock'
                        }
                    />
                )}

                {/* Security badge */}
                <div className="unlock-badge">
                    <span className="badge-dot" />
                    Zero-Knowledge • Offline • Encrypted
                </div>
            </div>
        </div>
    );
}
