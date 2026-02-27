import { useState } from 'react'
import { Button, Typography, Space, message, Tag } from 'antd'
import {
    EditOutlined,
    DeleteOutlined,
    CopyOutlined,
    CheckOutlined,
    EyeOutlined,
    EyeInvisibleOutlined,
    UserOutlined,
    KeyOutlined,
    StarOutlined,
    StarFilled,
    ReloadOutlined,
    ArrowLeftOutlined,
    FolderOutlined
} from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useTranslation } from 'react-i18next'
import { EntryDetail } from '../../types'

const { Title } = Typography

interface VaultDetailProps {
    entry: EntryDetail | null
    folderName?: string
    folderColor?: string | null
    isActive?: boolean
    onEdit: () => void
    onDelete: (id: string) => void
    onFavoriteToggle: (id: string) => void
    onRestore: (id: string) => void
    onBack?: () => void
}

const getInitial = (title: string) => title.charAt(0).toUpperCase()



export function VaultDetail({ entry, folderName, folderColor, isActive, onEdit, onDelete, onFavoriteToggle, onRestore, onBack }: VaultDetailProps) {
    const { t } = useTranslation()
    const [showPassword, setShowPassword] = useState(false)
    const [copied, setCopied] = useState<string | null>(null)

    const handleCopy = async (text: string, field: string) => {
        await navigator.clipboard.writeText(text)
        setCopied(field)
        // message.success(`${field} copied`)  => 最好映射具体词汇，为简化先使用替换法
        message.success(t('detail.copied').replace('{{field}}', field))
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
            <div className={`vault-detail-col empty ${isActive ? 'active' : ''}`} data-tauri-drag-region>
                {onBack && (
                    <Button
                        type="text"
                        icon={<ArrowLeftOutlined />}
                        onClick={onBack}
                        style={{ position: 'absolute', left: 16, top: 16, color: 'var(--text-secondary)' }}
                    />
                )}
                <div style={{ color: 'var(--text-muted)' }}>{t('detail.empty')}</div>
            </div>
        )
    }



    return (
        <div className={`vault-detail-col ${isActive !== false ? 'active' : ''}`} data-tauri-drag-region>
            {/* Top Bar actions */}
            <div className="vd-topbar">
                {onBack && (
                    <Button
                        type="text"
                        icon={<ArrowLeftOutlined />}
                        onClick={onBack}
                        style={{ color: 'var(--text-secondary)', marginRight: '8px' }}
                    />
                )}
                <Space style={{ marginLeft: 'auto' }}>
                    <Button
                        type="text"
                        icon={entry.favorite ? <StarFilled style={{ color: 'var(--accent-amber)' }} /> : <StarOutlined />}
                        onClick={() => onFavoriteToggle(entry.id)}
                        style={{ color: entry.favorite ? 'var(--accent-amber)' : 'var(--text-secondary)' }}
                    />
                    {!entry.trash && (
                        <Button type="text" icon={<EditOutlined />} onClick={onEdit} style={{ color: 'var(--text-secondary)' }}>
                            {t('detail.btn_edit')}
                        </Button>
                    )}
                    {entry.trash && (
                        <Button type="text" icon={<ReloadOutlined />} onClick={() => onRestore(entry.id)} style={{ color: 'var(--accent-green)' }}>
                            {t('detail.btn_restore')}
                        </Button>
                    )}
                    <Button type="text" icon={<DeleteOutlined />} onClick={() => onDelete(entry.id)} style={{ color: 'var(--accent-red)' }}>
                        {entry.trash ? t('detail.btn_delete_perm') : t('detail.btn_trash')}
                    </Button>
                </Space>
            </div>

            <div className="vd-scrollable">
                <div className="vd-content">
                    {/* Header area (Icon & Title) */}
                    <div className="vd-header">
                        <div className="vd-huge-icon" style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)' }}>
                            <span>{getInitial(entry.title)}</span>
                        </div>
                        <Title level={2} style={{ color: 'var(--text-primary)', margin: '16px 0 8px', fontWeight: 600 }}>
                            {entry.title}
                        </Title>
                        {folderName && (
                            <Space style={{ marginBottom: '12px' }}>
                                <Tag icon={<FolderOutlined />} bordered={false} style={{ background: folderColor ? `${folderColor}15` : 'var(--bg-secondary)', color: folderColor || 'var(--text-secondary)', borderRadius: '4px' }}>
                                    {folderName}
                                </Tag>
                            </Space>
                        )}
                        {entry.url && (
                            <a href={entry.url} target="_blank" rel="noopener noreferrer" className="vd-link">
                                {entry.url}
                            </a>
                        )}
                    </div>

                    <div style={{ marginTop: '48px' }}>
                        <div className="vd-field-group">
                            <div className="vd-label">{t('detail.lbl_user')}</div>
                            <div className="vd-input-box">
                                <UserOutlined style={{ color: 'var(--text-muted)', marginRight: '12px' }} />
                                <span className="vd-input-text">{entry.username || t('detail.fallback_empty')}</span>
                                {entry.username && (
                                    <Button
                                        type="text"
                                        icon={copied === 'username' ? <CheckOutlined style={{ color: 'var(--accent-green)' }} /> : <CopyOutlined />}
                                        onClick={() => handleCopy(entry.username, 'username')}
                                        className="vd-copy-btn"
                                    />
                                )}
                            </div>
                        </div>

                        {/* EMAIL */}
                        <div className="vd-field-group">
                            <div className="vd-label">{t('detail.lbl_email', 'Email')}</div>
                            <div className="vd-input-box">
                                <UserOutlined style={{ color: 'var(--text-muted)', marginRight: '12px' }} />
                                <span className="vd-input-text">{entry.email || t('detail.fallback_empty')}</span>
                                {entry.email && (
                                    <Button
                                        type="text"
                                        icon={copied === 'email' ? <CheckOutlined style={{ color: 'var(--accent-green)' }} /> : <CopyOutlined />}
                                        onClick={() => handleCopy(entry.email, 'email')}
                                        className="vd-copy-btn"
                                    />
                                )}
                            </div>
                        </div>

                        {/* PASSWORD */}
                        <div className="vd-field-group">
                            <div className="vd-label">{t('detail.lbl_pwd')}</div>
                            <div className="vd-input-box">
                                <KeyOutlined style={{ color: 'var(--accent-primary)', marginRight: '12px' }} />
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
                                        icon={copied === 'password' ? <CheckOutlined style={{ color: 'var(--accent-green)' }} /> : <CopyOutlined />}
                                        onClick={() => handleCopy(entry.password, 'password')}
                                        className="vd-copy-btn"
                                    />
                                </Space>
                            </div>
                            {/* Fake password strength indicator */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
                                <div style={{ display: 'flex', gap: '4px', flex: 1, maxWidth: '120px' }}>
                                    <div style={{ height: '4px', flex: 1, background: 'var(--accent-green)', borderRadius: '2px' }} />
                                    <div style={{ height: '4px', flex: 1, background: 'var(--accent-green)', borderRadius: '2px' }} />
                                    <div style={{ height: '4px', flex: 1, background: 'var(--accent-green)', borderRadius: '2px' }} />
                                    <div style={{ height: '4px', flex: 1, background: 'var(--border-default)', borderRadius: '2px' }} />
                                </div>
                                <span style={{ color: 'var(--accent-green)', fontSize: '12px', fontWeight: 500 }}>{t('detail.strong_indicator')}</span>
                            </div>
                        </div>



                        {entry.notes && (
                            <div className="vd-field-group">
                                <div className="vd-label">{t('detail.lbl_notes')}</div>
                                <div className="vd-notes-box">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {entry.notes}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        )}

                        {/* TIMESTAMPS */}
                        <div className="vd-timestamps">
                            <span>{t('detail.lbl_created')}: {formatDate(entry.created_at)}</span>
                            <span>{t('detail.lbl_modified')}: {formatDate(entry.updated_at)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
