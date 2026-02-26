import { useState } from 'react'
import { Button, Tooltip, Input, Typography, Space, Progress, message } from 'antd'
import {
    EditOutlined,
    DeleteOutlined,
    CopyOutlined,
    CheckOutlined,
    EyeOutlined,
    EyeInvisibleOutlined,
    ArrowsAltOutlined,
    UserOutlined,
    KeyOutlined,
    StarOutlined,
    StarFilled,
    ReloadOutlined
} from '@ant-design/icons'
import { EntryDetail } from '../../types'

const { Title, Text, Paragraph } = Typography

interface VaultDetailProps {
    entry: EntryDetail | null
    onEdit: () => void
    onDelete: (id: string) => void
    onFavoriteToggle: (id: string) => void
    onRestore: (id: string) => void
}

const getInitial = (title: string) => title.charAt(0).toUpperCase()

const getAccentColor = (title: string) => {
    const colors = [
        '#6366f1',
        '#8b5cf6',
        '#ec4899',
        '#f59e0b',
        '#10b981',
        '#06b6d4',
        '#f43f5e',
        '#84cc16'
    ]
    let hash = 0
    for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash)
    return colors[Math.abs(hash) % colors.length]
}

export function VaultDetail({ entry, onEdit, onDelete, onFavoriteToggle, onRestore }: VaultDetailProps) {
    const [showPassword, setShowPassword] = useState(false)
    const [copied, setCopied] = useState<string | null>(null)

    const handleCopy = async (text: string, field: string) => {
        await navigator.clipboard.writeText(text)
        setCopied(field)
        message.success(`${field} copied`)
        setTimeout(() => setCopied(null), 2000)
        setTimeout(async () => {
            try {
                await navigator.clipboard.writeText('')
            } catch { }
        }, 30000)
    }

    const formatDate = (ts: number) => {
        const d = new Date(ts * 1000)
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }

    if (!entry) {
        return (
            <div className="vault-detail-col empty" data-tauri-drag-region>
                <div style={{ color: '#64748b' }}>Select an entry to view details</div>
            </div>
        )
    }

    const bgColor = getAccentColor(entry.title)

    return (
        <div className="vault-detail-col" data-tauri-drag-region>
            {/* Top Bar actions */}
            <div className="vd-topbar">
                <Button type="text" icon={<ArrowsAltOutlined />} style={{ color: '#94a3b8' }} />
                <Space>
                    <Button
                        type="text"
                        icon={entry.favorite ? <StarFilled style={{ color: '#eab308' }} /> : <StarOutlined />}
                        onClick={() => onFavoriteToggle(entry.id)}
                        style={{ color: entry.favorite ? '#eab308' : '#94a3b8' }}
                    />
                    {!entry.trash && (
                        <Button type="text" icon={<EditOutlined />} onClick={onEdit} style={{ color: '#94a3b8' }}>
                            Edit
                        </Button>
                    )}
                    {entry.trash && (
                        <Button type="text" icon={<ReloadOutlined />} onClick={() => onRestore(entry.id)} style={{ color: '#10b981' }}>
                            Restore
                        </Button>
                    )}
                    <Button type="text" icon={<DeleteOutlined />} onClick={() => onDelete(entry.id)} style={{ color: '#ef4444' }}>
                        {entry.trash ? 'Delete Permanently' : 'Trash'}
                    </Button>
                </Space>
            </div>

            <div className="vd-scrollable">
                <div className="vd-content">
                    {/* Header area (Icon & Title) */}
                    <div className="vd-header">
                        <div className="vd-huge-icon" style={{ background: '#f8fafc', color: '#0f172a' }}>
                            <span>{getInitial(entry.title)}</span>
                        </div>
                        <Title level={2} style={{ color: '#f8fafc', margin: '16px 0 8px', fontWeight: 600 }}>
                            {entry.title}
                        </Title>
                        {entry.url && (
                            <a href={entry.url} target="_blank" rel="noopener noreferrer" className="vd-link">
                                {entry.url}
                            </a>
                        )}
                    </div>

                    <div style={{ marginTop: '48px' }}>
                        {/* USERNAME */}
                        <div className="vd-field-group">
                            <div className="vd-label">USERNAME</div>
                            <div className="vd-input-box">
                                <UserOutlined style={{ color: '#64748b', marginRight: '12px' }} />
                                <span className="vd-input-text">{entry.username || '—'}</span>
                                {entry.username && (
                                    <Button
                                        type="text"
                                        icon={copied === 'username' ? <CheckOutlined style={{ color: '#10b981' }} /> : <CopyOutlined />}
                                        onClick={() => handleCopy(entry.username, 'username')}
                                        className="vd-copy-btn"
                                    />
                                )}
                            </div>
                        </div>

                        {/* PASSWORD */}
                        <div className="vd-field-group">
                            <div className="vd-label">PASSWORD</div>
                            <div className="vd-input-box">
                                <KeyOutlined style={{ color: '#3b82f6', marginRight: '12px' }} />
                                <span className="vd-input-text" style={{ fontFamily: showPassword ? 'inherit' : 'monospace', letterSpacing: showPassword ? 'normal' : '2px' }}>
                                    {showPassword ? entry.password : '•'.repeat(16)}
                                </span>
                                <Space>
                                    <Button
                                        type="text"
                                        icon={showPassword ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="vd-copy-btn"
                                    />
                                    <Button
                                        type="text"
                                        icon={copied === 'password' ? <CheckOutlined style={{ color: '#10b981' }} /> : <CopyOutlined />}
                                        onClick={() => handleCopy(entry.password, 'password')}
                                        className="vd-copy-btn"
                                    />
                                </Space>
                            </div>
                            {/* Fake password strength indicator */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
                                <div style={{ display: 'flex', gap: '4px', flex: 1, maxWidth: '120px' }}>
                                    <div style={{ height: '4px', flex: 1, background: '#10b981', borderRadius: '2px' }} />
                                    <div style={{ height: '4px', flex: 1, background: '#10b981', borderRadius: '2px' }} />
                                    <div style={{ height: '4px', flex: 1, background: '#10b981', borderRadius: '2px' }} />
                                    <div style={{ height: '4px', flex: 1, background: '#475569', borderRadius: '2px' }} />
                                </div>
                                <span style={{ color: '#10b981', fontSize: '12px', fontWeight: 500 }}>Strong</span>
                            </div>
                        </div>



                        {/* NOTES */}
                        {entry.notes && (
                            <div className="vd-field-group">
                                <div className="vd-label">NOTES</div>
                                <div className="vd-notes-box">
                                    {entry.notes}
                                </div>
                            </div>
                        )}

                        {/* TIMESTAMPS */}
                        <div className="vd-timestamps">
                            <span>Created: {formatDate(entry.created_at)}</span>
                            <span>Modified: {formatDate(entry.updated_at)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
