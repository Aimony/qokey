import { Typography, Button, Dropdown, MenuProps } from 'antd'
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
    GlobalOutlined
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
    folders: { id: string, name: string, icon: string | null }[]
    onAddFolder: () => void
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
}: VaultSidebarProps) {
    const { theme, toggleTheme } = useTheme()
    const { t, i18n } = useTranslation()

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
            <div className="vs-section" style={{ flex: 1 }}>
                <div className="vs-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{t('sidebar.folders')}</span>
                    <Button type="text" size="small" icon={<PlusOutlined />} onClick={onAddFolder} style={{ color: 'var(--text-muted)' }} />
                </div>
                <div className="vs-nav-items">
                    {folders.map((item) => (
                        <div
                            key={item.id}
                            className={`vs-nav-item ${activeTab === item.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(item.id)}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <span style={{ color: activeTab === item.id ? 'var(--accent-primary)' : 'var(--text-secondary)' }}><FolderFilled /></span>
                                <span className="vs-nav-label" style={{ color: activeTab === item.id ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{item.name}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* User Profile */}
            <div className="vs-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                    <div className="vs-avatar">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=qokey" alt="avatar" />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            alex@qokey.io
                        </span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{t('common.online')}</span>
                    </div>
                </div>
                <Dropdown menu={{ items: settingsMenu }} placement="topLeft" trigger={['click']}>
                    <Button
                        type="text"
                        icon={<SettingFilled />}
                        style={{ color: 'var(--text-secondary)' }}
                    />
                </Dropdown>
            </div>
        </div>
    )
}
