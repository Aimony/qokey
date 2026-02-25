import { useState } from 'react';
import { PasswordGenerator } from './PasswordGenerator';
import './EntryForm.css';

interface EntryFormProps {
    onSubmit: (data: {
        title: string;
        username: string;
        password: string;
        url?: string;
        notes?: string;
    }) => void;
    onCancel: () => void;
    initial?: {
        title: string;
        username: string;
        password: string;
        url?: string;
        notes?: string;
    };
    mode: 'add' | 'edit';
}

export function EntryForm({ onSubmit, onCancel, initial, mode }: EntryFormProps) {
    const [title, setTitle] = useState(initial?.title || '');
    const [username, setUsername] = useState(initial?.username || '');
    const [password, setPassword] = useState(initial?.password || '');
    const [url, setUrl] = useState(initial?.url || '');
    const [notes, setNotes] = useState(initial?.notes || '');
    const [showPassword, setShowPassword] = useState(false);
    const [showGenerator, setShowGenerator] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = () => {
        const errs: Record<string, string> = {};
        if (!title.trim()) errs.title = 'Title is required';
        if (!password.trim()) errs.password = 'Password is required';
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        onSubmit({
            title: title.trim(),
            username: username.trim(),
            password,
            url: url.trim() || undefined,
            notes: notes.trim() || undefined,
        });
    };

    return (
        <>
            <form className="ef-form animate-fade-in" onSubmit={handleSubmit}>
                <h3 className="ef-title">
                    {mode === 'add' ? 'Add New Entry' : 'Edit Entry'}
                </h3>

                <div className="ef-field">
                    <label className="ef-label">Title *</label>
                    <input
                        className={`ef-input ${errors.title ? 'ef-input-error' : ''}`}
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        placeholder="e.g. GitHub"
                        autoComplete="off"
                        spellCheck={false}
                    />
                    {errors.title && <span className="ef-error">{errors.title}</span>}
                </div>

                <div className="ef-field">
                    <label className="ef-label">Username / Email</label>
                    <input
                        className="ef-input"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        placeholder="user@example.com"
                        autoComplete="off"
                        spellCheck={false}
                        style={{ imeMode: 'disabled' } as any}
                    />
                </div>

                <div className="ef-field">
                    <label className="ef-label">Password *</label>
                    <div className="ef-password-row">
                        <input
                            className={`ef-input ef-password-input ${errors.password ? 'ef-input-error' : ''}`}
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="Enter password"
                            autoComplete="new-password"
                            spellCheck={false}
                            style={{ imeMode: 'disabled' } as any}
                        />
                        <button
                            type="button"
                            className="ef-toggle-pw"
                            onClick={() => setShowPassword(!showPassword)}
                            title={showPassword ? 'Hide' : 'Show'}
                        >
                            {showPassword ? '🙈' : '👁'}
                        </button>
                        <button
                            type="button"
                            className="ef-gen-btn"
                            onClick={() => setShowGenerator(true)}
                            title="Generate password"
                        >
                            🎲
                        </button>
                    </div>
                    {errors.password && <span className="ef-error">{errors.password}</span>}
                </div>

                <div className="ef-field">
                    <label className="ef-label">URL</label>
                    <input
                        className="ef-input"
                        value={url}
                        onChange={e => setUrl(e.target.value)}
                        placeholder="https://example.com"
                        autoComplete="off"
                        spellCheck={false}
                    />
                </div>

                <div className="ef-field">
                    <label className="ef-label">Notes</label>
                    <textarea
                        className="ef-input ef-textarea"
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="Optional notes..."
                        rows={3}
                        autoComplete="off"
                        spellCheck={false}
                    />
                </div>

                <div className="ef-actions">
                    <button type="button" className="ef-btn-cancel" onClick={onCancel}>Cancel</button>
                    <button type="submit" className="ef-btn-submit">
                        {mode === 'add' ? 'Save Entry' : 'Update'}
                    </button>
                </div>
            </form>

            {showGenerator && (
                <PasswordGenerator
                    onUse={(pw) => { setPassword(pw); setShowGenerator(false); }}
                    onClose={() => setShowGenerator(false)}
                />
            )}
        </>
    );
}
