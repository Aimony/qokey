import { useState, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import './PasswordGenerator.css';

interface PasswordGeneratorProps {
    onUse?: (password: string) => void;
    onClose?: () => void;
}

export function PasswordGenerator({ onUse, onClose }: PasswordGeneratorProps) {
    const [password, setPassword] = useState('');
    const [length, setLength] = useState(20);
    const [uppercase, setUppercase] = useState(true);
    const [lowercase, setLowercase] = useState(true);
    const [digits, setDigits] = useState(true);
    const [symbols, setSymbols] = useState(true);
    const [copied, setCopied] = useState(false);

    const generate = useCallback(async () => {
        try {
            const result = await invoke<string>('generate_password', {
                length,
                useUppercase: uppercase,
                useLowercase: lowercase,
                useDigits: digits,
                useSymbols: symbols,
            });
            setPassword(result);
            setCopied(false);
        } catch (e: any) {
            console.error('Generate error:', e);
        }
    }, [length, uppercase, lowercase, digits, symbols]);

    const handleCopy = async () => {
        if (password) {
            await navigator.clipboard.writeText(password);
            setCopied(true);
            // Auto-clear clipboard after 30 seconds
            setTimeout(async () => {
                try {
                    await navigator.clipboard.writeText('');
                } catch { }
            }, 30000);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleUse = () => {
        if (password && onUse) {
            onUse(password);
        }
    };

    // Strength calculation
    const getStrength = () => {
        let pool = 0;
        if (lowercase) pool += 26;
        if (uppercase) pool += 26;
        if (digits) pool += 10;
        if (symbols) pool += 26;
        const entropy = length * Math.log2(pool || 1);
        if (entropy < 40) return { label: 'Weak', color: 'var(--accent-red)', pct: 25 };
        if (entropy < 60) return { label: 'Fair', color: 'var(--accent-amber)', pct: 50 };
        if (entropy < 80) return { label: 'Strong', color: 'var(--accent-green)', pct: 75 };
        return { label: 'Very Strong', color: 'var(--accent-green)', pct: 100 };
    };

    const strength = getStrength();

    return (
        <div className="pg-overlay" onClick={onClose}>
            <div className="pg-panel animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="pg-header">
                    <h3>Password Generator</h3>
                    {onClose && <button className="pg-close" onClick={onClose}>✕</button>}
                </div>

                {/* Generated password */}
                <div className="pg-output">
                    <code className="pg-password">{password || 'Click Generate'}</code>
                    <div className="pg-output-actions">
                        <button className="pg-btn-icon" onClick={handleCopy} disabled={!password} title="Copy">
                            {copied ? '✓' : '📋'}
                        </button>
                    </div>
                </div>

                {/* Strength bar */}
                {password && (
                    <div className="pg-strength">
                        <div className="pg-strength-bar">
                            <div className="pg-strength-fill" style={{ width: `${strength.pct}%`, background: strength.color }} />
                        </div>
                        <span className="pg-strength-label" style={{ color: strength.color }}>{strength.label}</span>
                    </div>
                )}

                {/* Options */}
                <div className="pg-options">
                    <div className="pg-slider-row">
                        <label>Length: {length}</label>
                        <input
                            type="range"
                            min={8}
                            max={64}
                            value={length}
                            onChange={e => setLength(parseInt(e.target.value))}
                            className="pg-slider"
                        />
                    </div>
                    <div className="pg-toggles">
                        <label className="pg-toggle">
                            <input type="checkbox" checked={lowercase} onChange={e => setLowercase(e.target.checked)} />
                            <span>a-z</span>
                        </label>
                        <label className="pg-toggle">
                            <input type="checkbox" checked={uppercase} onChange={e => setUppercase(e.target.checked)} />
                            <span>A-Z</span>
                        </label>
                        <label className="pg-toggle">
                            <input type="checkbox" checked={digits} onChange={e => setDigits(e.target.checked)} />
                            <span>0-9</span>
                        </label>
                        <label className="pg-toggle">
                            <input type="checkbox" checked={symbols} onChange={e => setSymbols(e.target.checked)} />
                            <span>#$%</span>
                        </label>
                    </div>
                </div>

                {/* Actions */}
                <div className="pg-actions">
                    <button className="pg-generate" onClick={generate}>Generate</button>
                    {onUse && (
                        <button className="pg-use" onClick={handleUse} disabled={!password}>Use Password</button>
                    )}
                </div>
            </div>
        </div>
    );
}
