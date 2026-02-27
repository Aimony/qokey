import { Typography, Button, Dropdown, MenuProps, Input } from 'antd'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    LockFilled,
    PlusOutlined,
    AppstoreFilled,
    StarFilled,
    DeleteFilled,
    FolderFilled,
    SettingFilled,
    ApiOutlined,
    KeyOutlined,
    UnlockOutlined,
    BulbFilled,
    BulbOutlined,
    GlobalOutlined,
    FolderOpenOutlined,
    EditOutlined,
    BgColorsOutlined
} from '@ant-design/icons'
import { useTheme } from '../../contexts/ThemeContext'

const { Title, Text } = Typography

interface VaultSidebarProps {
    onAdd: () => void
    onOpenGenerator: () => void
    onChangePassword: () => void
    onLock: () => void
    activeTab: string
    setActiveTab: (tab: string) => void
    counts: { all: number, favorites: number, trash: number }
    folders: { id: string, name: string, icon: string | null, color: string | null }[]
    onAddFolder: () => void
    onOpenVaultFolder: () => void
    onRenameFolder: (id: string, name: string) => void
    onColorFolder: (id: string, color: string | null) => void
}

export function VaultSidebar({
    onAdd,
    onOpenGenerator,
    onChangePassword,
    onLock,
    activeTab,
    setActiveTab,
    counts,
    folders,
    onAddFolder,
    onOpenVaultFolder,
    onRenameFolder,
    onColorFolder,
}: VaultSidebarProps) {
    const { theme, toggleTheme } = useTheme()
    const { t, i18n } = useTranslation()
    const [editingFolderId, setEditingFolderId] = useState<string | null>(null)
    const [editFolderName, setEditFolderName] = useState('')

    const PRESET_COLORS = [
        '#ef4444', // Red
        '#f97316', // Orange
        '#f59e0b', // Amber
        '#84cc16', // Lime
        '#22c55e', // Green
        '#06b6d4', // Cyan
        '#3b82f6', // Blue
        '#6366f1', // Indigo
        '#a855f7', // Purple
        '#ec4899', // Pink
    ]

    const handleLanguageMenuClick = () => {
        i18n.changeLanguage(i18n.language.startsWith('zh') ? 'en' : 'zh')
    }

    const settingsMenu: MenuProps['items'] = [
        {
            key: 'theme',
            icon: theme === 'light' ? <BulbFilled /> : <BulbOutlined />,
            label: theme === 'light' ? t('common.theme_dark') : t('common.theme_light'),
            onClick: toggleTheme,
        },
        {
            key: 'language',
            icon: <GlobalOutlined />,
            label: t('common.language'),
            onClick: handleLanguageMenuClick,
        },
        {
            key: 'generator',
            icon: <ApiOutlined />,
            label: t('sidebar.password_generator'),
            onClick: onOpenGenerator,
        },
        {
            key: 'change_pwd',
            icon: <KeyOutlined />,
            label: t('sidebar.change_master_password'),
            onClick: onChangePassword,
        },
        {
            key: 'open_folder',
            icon: <FolderOpenOutlined />,
            label: t('sidebar.open_vault_folder'),
            onClick: onOpenVaultFolder,
        },
        {
            type: 'divider',
        },
        {
            key: 'lock',
            icon: <UnlockOutlined />,
            label: t('sidebar.lock_vault'),
            danger: true,
            onClick: onLock,
        },
    ]

    const navItems = [
        { id: 'all', icon: <AppstoreFilled />, label: t('sidebar.all_items'), count: counts.all, color: 'var(--accent-primary)' },
        { id: 'favorites', icon: <StarFilled />, label: t('sidebar.favorites'), count: counts.favorites, color: 'var(--text-secondary)' },
        { id: 'trash', icon: <DeleteFilled />, label: t('sidebar.trash'), count: counts.trash, color: 'var(--text-secondary)' },
    ]

    return (
        <div className="vault-sidebar" data-tauri-drag-region>
            {/* Brand */}
            <div className="vs-brand" data-tauri-drag-region>
                <div className="vs-logo">
                    <LockFilled />
                </div>
                <div>
                    <Title level={4} style={{ margin: 0, color: 'var(--text-primary)', fontSize: '16px' }}>
                        {t('sidebar.vault_title')}
                    </Title>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <div
                            style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                background: 'var(--accent-green)',
                            }}
                        />
                        <Text style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{t('sidebar.zero_knowledge')}</Text>
                    </div>
                </div>
            </div>

            {/* Add Button */}
            <div style={{ padding: '0 20px', marginBottom: '24px' }}>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    block
                    size="large"
                    onClick={onAdd}
                    style={{
                        background: 'var(--accent-primary)',
                        borderRadius: '8px',
                        height: '40px',
                        fontWeight: 600,
                        border: 'none',
                    }}
                >
                    {t('sidebar.new_entry')}
                </Button>
            </div>

            {/* Main Nav */}
            <div className="vs-section">
                <div className="vs-nav-items">
                    {navItems.map((item) => (
                        <div
                            key={item.id}
                            className={`vs-nav-item ${activeTab === item.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(item.id)}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{ color: activeTab === item.id ? 'var(--accent-primary)' : item.color }}>
                                    {item.icon}
                                </span>
                                <span className="vs-nav-label">{item.label}</span>
                            </div>
                            {item.id !== 'all' && item.count > 0 && (
                                <div className="vs-nav-count">{item.count}</div>
                            )}
                            {item.id === 'all' && (
                                <div className="vs-nav-count">{item.count}</div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Folders Nav */}
            <div className="vs-section" style={{ flex: 1, overflowY: 'auto', marginBottom: 0 }}>
                <div className="vs-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'var(--bg-secondary)', zIndex: 1, padding: '8px 8px 12px' }}>
                    <span>{t('sidebar.folders')}</span>
                    <Button type="text" size="small" icon={<PlusOutlined />} onClick={onAddFolder} style={{ color: 'var(--text-muted)' }} />
                </div>
                <div className="vs-nav-items">
                    {folders.map((item) => {
                        const colorContent = (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', padding: '8px' }}>
                                {PRESET_COLORS.map(color => (
                                    <div
                                        key={color}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onColorFolder(item.id, color);
                                        }}
                                        style={{
                                            width: '24px',
                                            height: '24px',
                                            borderRadius: '50%',
                                            backgroundColor: color,
                                            cursor: 'pointer',
                                            border: item.color === color ? '2px solid var(--text-primary)' : '2px solid transparent',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                        }}
                                    />
                                ))}
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onColorFolder(item.id, '');
                                    }}
                                    style={{ gridColumn: 'span 5', marginTop: '4px', textAlign: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}
                                >
                                    {t('common.clear')}
                                </div>
                            </div>
                        );

                        const folderContextMenu: MenuProps['items'] = [
                            {
                                key: 'edit',
                                icon: <EditOutlined />,
                                label: t('sidebar.menu_edit_folder'),
                                onClick: (e) => {
                                    e.domEvent.stopPropagation();
                                    setEditingFolderId(item.id);
                                    setEditFolderName(item.name);
                                },
                            },
                            {
                                key: 'color_picker',
                                icon: <BgColorsOutlined />,
                                label: t('sidebar.menu_color_folder'),
                                children: [
                                    {
                                        key: 'palette',
                                        style: { padding: '8px', height: 'auto', backgroundColor: 'transparent' },
                                        label: colorContent
                                    }
                                ]
                            }
                        ];

                        return (
                            <Dropdown key={item.id} menu={{ items: folderContextMenu }} trigger={['contextMenu']}>
                                <div
                                    className={`vs-nav-item ${activeTab === item.id ? 'active' : ''}`}
                                    onClick={() => setActiveTab(item.id)}
                                    style={{ position: 'relative' }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                                        <span style={{ color: item.color ? item.color : (activeTab === item.id ? 'var(--accent-primary)' : 'var(--text-secondary)') }}>
                                            <FolderFilled />
                                        </span>
                                        {editingFolderId === item.id ? (
                                            <Input
                                                size="small"
                                                value={editFolderName}
                                                autoFocus
                                                onClick={e => e.stopPropagation()}
                                                onChange={e => setEditFolderName(e.target.value)}
                                                onPressEnter={() => {
                                                    if (editFolderName.trim()) {
                                                        onRenameFolder(item.id, editFolderName.trim());
                                                    }
                                                    setEditingFolderId(null);
                                                }}
                                                onBlur={() => {
                                                    if (editFolderName.trim() && editFolderName !== item.name) {
                                                        onRenameFolder(item.id, editFolderName.trim());
                                                    }
                                                    setEditingFolderId(null);
                                                }}
                                            />
                                        ) : (
                                            <span className="vs-nav-label" style={{ color: activeTab === item.id ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                                                {item.name}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </Dropdown>
                        )
                    })}
                </div>
            </div>

            {/* Footer actions */}
            <div className="vs-footer" style={{ padding: '8px 12px' }}>
                <Dropdown menu={{ items: settingsMenu }} placement="topLeft" trigger={['click']}>
                    <div className="vs-nav-item" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)', justifyContent: 'flex-start' }}>
                        <SettingFilled style={{ fontSize: '16px' }} />
                        <span className="vs-nav-label" style={{ color: 'inherit' }}>{t('common.settings')}</span>
                    </div>
                </Dropdown>
            </div>
        </div>
    )
}
