import { Input, Empty, Button } from 'antd'
import { SearchOutlined, FilterOutlined, MenuOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { EntryMeta } from '../../types'

interface VaultListProps {
    entries: EntryMeta[]
    search: string
    setSearch: (val: string) => void
    selectedId: string | null
    onSelect: (id: string) => void
    onToggleSidebar?: () => void
    showMenuButton?: boolean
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

export function VaultList({
    entries,
    search,
    setSearch,
    selectedId,
    onSelect,
    onToggleSidebar,
    showMenuButton,
}: VaultListProps) {
    const { t } = useTranslation()
    const filtered = entries.filter((e) =>
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.username.toLowerCase().includes(search.toLowerCase()) ||
        e.email.toLowerCase().includes(search.toLowerCase()) ||
        (e.url && e.url.toLowerCase().includes(search.toLowerCase()))
    )

    return (
        <div className="vault-list-col">
            {/* Header / Search */}
            <div className="vl-header" data-tauri-drag-region>
                <div style={{ padding: '20px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {showMenuButton && (
                        <Button
                            type="text"
                            icon={<MenuOutlined />}
                            onClick={onToggleSidebar}
                            style={{ color: 'var(--text-secondary)', fontSize: '18px', padding: '0 8px' }}
                        />
                    )}
                    <Input
                        prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
                        placeholder={t('vault.search_placeholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        allowClear
                        size="large"
                        className="vs-search-input"
                    />
                    <Button
                        type="text"
                        icon={<FilterOutlined />}
                        style={{ color: 'var(--text-secondary)', fontSize: '18px' }}
                    />
                </div>
            </div>

            {/* List */}
            <div className="vl-content">
                {filtered.length === 0 ? (
                    <Empty
                        description={<span style={{ color: 'var(--text-muted)' }}>{t('vault.no_data')}</span>}
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        style={{ marginTop: '40px' }}
                    />
                ) : (
                    <div className="vl-items">
                        {filtered.map((entry) => {
                            const isActive = entry.id === selectedId;
                            const bgColor = getAccentColor(entry.title);
                            return (
                                <div
                                    key={entry.id}
                                    className={`vl-item ${isActive ? 'active' : ''}`}
                                    onClick={() => onSelect(entry.id)}
                                >
                                    <div
                                        className="v-item-icon"
                                        style={{
                                            background: isActive ? 'var(--text-primary)' : bgColor,
                                            color: isActive ? 'var(--bg-primary)' : '#fff'
                                        }}
                                    >
                                        <span>{getInitial(entry.title)}</span>
                                    </div>
                                    <div className="v-item-info">
                                        <span className="v-item-title">{entry.title}</span>
                                        <span className="v-item-desc">{entry.username || entry.email || '—'}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}
