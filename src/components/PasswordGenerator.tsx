import { useState, useCallback, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Modal, Slider, Checkbox, Button, Input, Space, Typography, Progress, message } from 'antd';
import { CopyOutlined, CheckOutlined, ReloadOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface PasswordGeneratorProps {
    onUse?: (password: string) => void;
    onClose: () => void;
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
            message.error('Failed to generate password');
        }
    }, [length, uppercase, lowercase, digits, symbols]);

    // Initial generate
    useEffect(() => {
        generate();
    }, []);

    const handleCopy = async () => {
        if (password) {
            await navigator.clipboard.writeText(password);
            setCopied(true);
            message.success('Password copied to clipboard');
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
        if (entropy < 40) return { label: 'Weak', color: '#ff4d4f', pct: 25 };
        if (entropy < 60) return { label: 'Fair', color: '#faad14', pct: 50 };
        if (entropy < 80) return { label: 'Strong', color: '#52c41a', pct: 75 };
        return { label: 'Very Strong', color: '#52c41a', pct: 100 };
    };

    const strength = getStrength();

    return (
        <Modal
            title="Password Generator"
            open={true}
            onCancel={onClose}
            footer={null}
            centered
        >
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <Space.Compact style={{ width: '100%' }}>
                    <Input
                        value={password}
                        readOnly
                        size="large"
                        placeholder="Click Generate"
                        style={{ fontFamily: 'monospace', fontSize: '1.2rem', textAlign: 'center' }}
                    />
                    <Button
                        size="large"
                        icon={copied ? <CheckOutlined /> : <CopyOutlined />}
                        onClick={handleCopy}
                        disabled={!password}
                    />
                    <Button
                        size="large"
                        icon={<ReloadOutlined />}
                        onClick={generate}
                    />
                </Space.Compact>

                {password && (
                    <div>
                        <Progress
                            percent={strength.pct}
                            strokeColor={strength.color}
                            showInfo={false}
                            size="small"
                        />
                        <Text style={{ color: strength.color, display: 'block', textAlign: 'right', fontSize: '0.8rem', marginTop: 4 }}>
                            {strength.label}
                        </Text>
                    </div>
                )}

                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text>Length</Text>
                        <Text strong>{length}</Text>
                    </div>
                    <Slider
                        min={8}
                        max={64}
                        value={length}
                        onChange={setLength}
                    />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <Checkbox checked={lowercase} onChange={e => setLowercase(e.target.checked)}>a-z (Lowercase)</Checkbox>
                    <Checkbox checked={uppercase} onChange={e => setUppercase(e.target.checked)}>A-Z (Uppercase)</Checkbox>
                    <Checkbox checked={digits} onChange={e => setDigits(e.target.checked)}>0-9 (Digits)</Checkbox>
                    <Checkbox checked={symbols} onChange={e => setSymbols(e.target.checked)}>#$& (Symbols)</Checkbox>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
                    <Button size="large" onClick={onClose}>Cancel</Button>
                    {onUse ? (
                        <Button type="primary" size="large" onClick={handleUse} disabled={!password}>
                            Use Password
                        </Button>
                    ) : (
                        <Button type="primary" size="large" onClick={generate}>
                            Regenerate
                        </Button>
                    )}
                </div>
            </Space>
        </Modal>
    );
}
