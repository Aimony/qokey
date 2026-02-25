import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { EntryForm } from '../components/EntryForm';
import { PasswordGenerator } from '../components/PasswordGenerator';
import './VaultScreen.css';

interface EntryMeta {
    id: string;
    title: string;
    username: string;
    url: string | null;
    created_at: number;
    updated_at: number;
}

interface EntryDetail extends EntryMeta {
    password: string;
    notes: string | null;
}

interface VaultScreenProps {
    onLocked: () => void;
}

export function VaultScreen({ onLocked }: VaultScreenProps) {
    const [entries, setEntries] = useState<EntryMeta[]>([]);
    const [search, setSearch] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [selectedEntry, setSelectedEntry] = useState<EntryDetail | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [copied, setCopied] = useState<string | null>(null);
    const [view, setView] = useState<'list' | 'add' | 'edit'>('list');
    const [showGenerator, setShowGenerator] = useState(false);

    const loadEntries = useCallback(async () => {
        try {
            const result = await invoke<EntryMeta[]>('list_entries');
            setEntries(result);
        } catch (e) {
            console.error('Failed to load entries:', e);
        }
    }, []);

    useEffect(() => {
        loadEntries();
    }, [loadEntries]);

    const handleSelect = async (id: string) => {
        if (selectedId === id) {
            setSelectedId(null);
            setSelectedEntry(null);
            setShowPassword(false);
            return;
        }
        try {
            const detail = await invoke<EntryDetail>('get_entry', { id });
            setSelectedId(id);
            setSelectedEntry(detail);
            setShowPassword(false);
        } catch (e) {
            console.error('Failed to get entry:', e);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await invoke('delete_entry', { id });
            setSelectedId(null);
            setSelectedEntry(null);
            await loadEntries();
        } catch (e) {
            console.error('Failed to delete entry:', e);
        }
    };

    const handleLock = async () => {
        try {
            await invoke('lock_vault');
            onLocked();
        } catch (e) {
            console.error('Failed to lock vault:', e);
        }
    };

    const handleCopy = async (text: string, field: string) => {
        await navigator.clipboard.writeText(text);
        setCopied(field);
        setTimeout(() => setCopied(null), 2000);
        // Auto-clear clipboard after 30s
        setTimeout(async () => {
            try { await navigator.clipboard.writeText(''); } catch { }
        }, 30000);
    };

    const handleAddSubmit = async (data: any) => {
        try {
            await invoke('add_entry', { input: data });
            setView('list');
            await loadEntries();
        } catch (e) {
            console.error('Failed to add entry:', e);
        }
    };

    const handleEditSubmit = async (data: any) => {
        if (!selectedId) return;
        try {
            await invoke('update_entry', { id: selectedId, input: data });
            setView('list');
            setSelectedId(null);
            setSelectedEntry(null);
            await loadEntries();
        } catch (e) {
            console.error('Failed to update entry:', e);
        }
    };

    const filtered = entries.filter(e =>
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.username.toLowerCase().includes(search.toLowerCase()) ||
        (e.url && e.url.toLowerCase().includes(search.toLowerCase()))
    );

    // Format timestamp
    const formatDate = (ts: number) => {
        const d = new Date(ts * 1000);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // Get favicon initial
    const getInitial = (title: string) => {
        return title.charAt(0).toUpperCase();
    };

    const getAccentColor = (title: string) => {
        const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f43f5e', '#84cc16'];
        let hash = 0;
        for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
        return colors[Math.abs(hash) % colors.length];
    };

    if (view === 'add') {
        return (
            <div className="vault-screen">
                <div className="vault-form-container animate-fade-in">
                    <EntryForm mode="add" onSubmit={handleAddSubmit} onCancel={() => setView('list')} />
                </div>
            </div>
        );
    }

    if (view === 'edit' && selectedEntry) {
        return (
            <div className="vault-screen">
                <div className="vault-form-container animate-fade-in">
                    <EntryForm
                        mode="edit"
                        initial={{
                            title: selectedEntry.title,
                            username: selectedEntry.username,
                            password: selectedEntry.password,
                            url: selectedEntry.url || undefined,
                            notes: selectedEntry.notes || undefined,
                        }}
                        onSubmit={handleEditSubmit}
                        onCancel={() => setView('list')}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="vault-screen">
            {/* ── Titlebar ── */}
            <div className="vault-titlebar" data-tauri-drag-region>
                <div className="vault-titlebar-brand">
                    <span className="vault-logo-mini">🔐</span>
                    <span className="vault-title-text">qokey</span>
                </div>
                <div className="vault-titlebar-actions">
                    <button className="vt-btn" onClick={() => setShowGenerator(true)} title="Password Generator">🎲</button>
                    <button className="vt-btn vt-lock" onClick={handleLock} title="Lock Vault">🔒</button>
                </div>
            </div>

            {/* ── Main Content ── */}
            <div className="vault-body">
                {/* Sidebar / List */}
                <div className="vault-list-panel">
                    {/* Search */}
                    <div className="vault-search-bar">
                        <span className="vault-search-icon">🔍</span>
                        <input
                            className="vault-search-input"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search entries..."
                            autoComplete="off"
                            spellCheck={false}
                        />
                        {search && (
                            <button className="vault-search-clear" onClick={() => setSearch('')}>✕</button>
                        )}
                    </div>

                    {/* Add button */}
                    <button className="vault-add-btn" onClick={() => setView('add')}>
                        <span>+</span> Add Entry
                    </button>

                    {/* Entry list */}
                    <div className="vault-entries">
                        {filtered.length === 0 ? (
                            <div className="vault-empty">
                                {entries.length === 0
                                    ? <><span className="vault-empty-icon">🏦</span><p>Your vault is empty</p><p className="vault-empty-hint">Add your first credential entry</p></>
                                    : <p>No matching entries</p>
                                }
                            </div>
                        ) : (
                            filtered.map((entry, idx) => (
                                <div
                                    key={entry.id}
                                    className={`vault-entry-card ${selectedId === entry.id ? 'active' : ''}`}
                                    onClick={() => handleSelect(entry.id)}
                                    style={{ animationDelay: `${idx * 30}ms` }}
                                >
                                    <div className="vec-icon" style={{ background: getAccentColor(entry.title) }}>
                                        {getInitial(entry.title)}
                                    </div>
                                    <div className="vec-info">
                                        <span className="vec-title">{entry.title}</span>
                                        <span className="vec-username">{entry.username || '—'}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Detail panel */}
                <div className="vault-detail-panel">
                    {selectedEntry ? (
                        <div className="vault-detail animate-fade-in">
                            <div className="vd-header">
                                <div className="vd-icon" style={{ background: getAccentColor(selectedEntry.title) }}>
                                    {getInitial(selectedEntry.title)}
                                </div>
                                <div>
                                    <h2 className="vd-title">{selectedEntry.title}</h2>
                                    <span className="vd-date">Updated {formatDate(selectedEntry.updated_at)}</span>
                                </div>
                            </div>

                            <div className="vd-fields">
                                {/* Username */}
                                <div className="vd-field">
                                    <label className="vd-label">Username</label>
                                    <div className="vd-value-row">
                                        <span className="vd-value">{selectedEntry.username || '—'}</span>
                                        {selectedEntry.username && (
                                            <button className="vd-copy" onClick={() => handleCopy(selectedEntry.username, 'username')}>
                                                {copied === 'username' ? '✓' : '📋'}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Password */}
                                <div className="vd-field">
                                    <label className="vd-label">Password</label>
                                    <div className="vd-value-row">
                                        <span className="vd-value vd-mono">
                                            {showPassword ? selectedEntry.password : '•'.repeat(Math.min(selectedEntry.password.length, 24))}
                                        </span>
                                        <button className="vd-copy" onClick={() => setShowPassword(!showPassword)}>
                                            {showPassword ? '🙈' : '👁'}
                                        </button>
                                        <button className="vd-copy" onClick={() => handleCopy(selectedEntry.password, 'password')}>
                                            {copied === 'password' ? '✓' : '📋'}
                                        </button>
                                    </div>
                                </div>

                                {/* URL */}
                                {selectedEntry.url && (
                                    <div className="vd-field">
                                        <label className="vd-label">URL</label>
                                        <div className="vd-value-row">
                                            <span className="vd-value vd-url">{selectedEntry.url}</span>
                                            <button className="vd-copy" onClick={() => handleCopy(selectedEntry.url!, 'url')}>
                                                {copied === 'url' ? '✓' : '📋'}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Notes */}
                                {selectedEntry.notes && (
                                    <div className="vd-field">
                                        <label className="vd-label">Notes</label>
                                        <p className="vd-notes">{selectedEntry.notes}</p>
                                    </div>
                                )}
                            </div>

                            {/* Detail actions */}
                            <div className="vd-actions">
                                <button className="vd-btn-edit" onClick={() => setView('edit')}>✏️ Edit</button>
                                <button className="vd-btn-delete" onClick={() => handleDelete(selectedEntry.id)}>🗑️ Delete</button>
                            </div>
                        </div>
                    ) : (
                        <div className="vault-detail-empty">
                            <span className="vde-icon">👈</span>
                            <p>Select an entry to view details</p>
                        </div>
                    )}
                </div>
            </div>

            {showGenerator && (
                <PasswordGenerator onClose={() => setShowGenerator(false)} />
            )}
        </div>
    );
}
