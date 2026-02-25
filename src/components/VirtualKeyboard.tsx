import { useRef, useState, useCallback, useEffect } from 'react';
import './VirtualKeyboard.css';

interface VirtualKeyboardProps {
    onSubmit: (passwordBytes: Uint8Array) => void;
    onCancel?: () => void;
    submitLabel?: string;
}

const ALPHA_KEYS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const DIGIT_KEYS = '0123456789'.split('');
const SYMBOL_KEYS = '!@#$%^&*()-_=+[]{};:,.?'.split('');

function shuffleArray<T>(arr: T[]): T[] {
    const shuffled = [...arr];
    const buf = new Uint32Array(shuffled.length);
    crypto.getRandomValues(buf);
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = buf[i] % (i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

export function VirtualKeyboard({ onSubmit, onCancel, submitLabel = 'Unlock' }: VirtualKeyboardProps) {
    const bufferRef = useRef<number[]>([]);
    const [length, setLength] = useState(0);
    const [alphaKeys, setAlphaKeys] = useState<string[]>([]);
    const [digitKeys, setDigitKeys] = useState<string[]>([]);
    const [symbolKeys, setSymbolKeys] = useState<string[]>([]);
    const [shiftActive, setShiftActive] = useState(false);
    const [activeLayer, setActiveLayer] = useState<'alpha' | 'digits' | 'symbols'>('alpha');

    // Shuffle on mount and on each re-shuffle
    const reshuffleAll = useCallback(() => {
        setAlphaKeys(shuffleArray(ALPHA_KEYS));
        setDigitKeys(shuffleArray(DIGIT_KEYS));
        setSymbolKeys(shuffleArray(SYMBOL_KEYS));
    }, []);

    useEffect(() => {
        reshuffleAll();
    }, [reshuffleAll]);

    const handleKeyPress = (char: string) => {
        const c = shiftActive ? char.toUpperCase() : char;
        bufferRef.current.push(c.charCodeAt(0));
        setLength(bufferRef.current.length);
    };

    const handleBackspace = () => {
        if (bufferRef.current.length > 0) {
            bufferRef.current.pop();
            setLength(bufferRef.current.length);
        }
    };

    const handleClear = () => {
        // Overwrite buffer contents
        for (let i = 0; i < bufferRef.current.length; i++) {
            bufferRef.current[i] = 0;
        }
        bufferRef.current.length = 0;
        setLength(0);
    };

    const handleSubmit = () => {
        if (bufferRef.current.length === 0) return;
        const arr = new Uint8Array(bufferRef.current);
        // Zeroize the local buffer immediately
        for (let i = 0; i < bufferRef.current.length; i++) {
            bufferRef.current[i] = 0;
        }
        bufferRef.current.length = 0;
        setLength(0);
        onSubmit(arr);
        // Reshuffle after submission
        reshuffleAll();
    };

    const currentKeys = activeLayer === 'alpha' ? alphaKeys
        : activeLayer === 'digits' ? digitKeys
            : symbolKeys;

    return (
        <div className="vk-container">
            {/* Password length indicator */}
            <div className="vk-display">
                <div className="vk-dots">
                    {Array.from({ length: Math.min(length, 32) }).map((_, i) => (
                        <span key={i} className="vk-dot" />
                    ))}
                    {length > 32 && <span className="vk-overflow">+{length - 32}</span>}
                </div>
                {length === 0 && <span className="vk-placeholder">Tap keys to enter password</span>}
            </div>

            {/* Layer tabs */}
            <div className="vk-layer-tabs">
                <button
                    className={`vk-tab ${activeLayer === 'alpha' ? 'active' : ''}`}
                    onClick={() => setActiveLayer('alpha')}
                >abc</button>
                <button
                    className={`vk-tab ${activeLayer === 'digits' ? 'active' : ''}`}
                    onClick={() => setActiveLayer('digits')}
                >123</button>
                <button
                    className={`vk-tab ${activeLayer === 'symbols' ? 'active' : ''}`}
                    onClick={() => setActiveLayer('symbols')}
                >#+=</button>
            </div>

            {/* Keyboard grid */}
            <div className="vk-grid">
                {currentKeys.map((char, idx) => (
                    <button
                        key={`${activeLayer}-${idx}`}
                        className="vk-key"
                        onPointerDown={(e) => {
                            e.preventDefault();
                            handleKeyPress(char);
                        }}
                        tabIndex={-1}
                    >
                        {activeLayer === 'alpha' && shiftActive ? char.toUpperCase() : char}
                    </button>
                ))}
            </div>

            {/* Action row */}
            <div className="vk-actions">
                {activeLayer === 'alpha' && (
                    <button
                        className={`vk-action-key ${shiftActive ? 'active' : ''}`}
                        onPointerDown={(e) => { e.preventDefault(); setShiftActive(!shiftActive); }}
                        tabIndex={-1}
                    >⇧</button>
                )}
                <button className="vk-action-key" onPointerDown={(e) => { e.preventDefault(); handleBackspace(); }} tabIndex={-1}>⌫</button>
                <button className="vk-action-key" onPointerDown={(e) => { e.preventDefault(); handleClear(); }} tabIndex={-1}>Clear</button>
                <button className="vk-action-key vk-shuffle" onPointerDown={(e) => { e.preventDefault(); reshuffleAll(); }} tabIndex={-1}>🔀</button>
                <button
                    className="vk-submit"
                    onPointerDown={(e) => { e.preventDefault(); handleSubmit(); }}
                    disabled={length === 0}
                    tabIndex={-1}
                >{submitLabel}</button>
            </div>

            {onCancel && (
                <button className="vk-cancel" onClick={onCancel}>Cancel</button>
            )}
        </div>
    );
}
