import { useState } from 'react'
import { Input, Empty, Button, Popover, DatePicker, Form } from 'antd'
import { SearchOutlined, FilterOutlined, MenuOutlined, UndoOutlined } from '@ant-design/icons'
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

interface FilterState {
    title: string
    username: string
    email: string
    notes: string
    createdRange: [number, number] | null
    updatedRange: [number, number] | null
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
    const [popoverOpen, setPopoverOpen] = useState(false)
    const [advancedFilters, setAdvancedFilters] = useState<FilterState>({
        title: '',
        username: '',
        email: '',
        notes: '',
        createdRange: null,
        updatedRange: null
    })

    const resetFilters = () => {
        setAdvancedFilters({
            title: '',
            username: '',
            email: '',
            notes: '',
            createdRange: null,
            updatedRange: null
        })
    }

    const filtered = entries.filter((e) => {
        const sl = search.toLowerCase()
        const matchGlobal =
            !search ||
            e.title.toLowerCase().includes(sl) ||
            e.username.toLowerCase().includes(sl) ||
            e.email.toLowerCase().includes(sl) ||
            (e.notes && e.notes.toLowerCase().includes(sl)) ||
            (e.url && e.url.toLowerCase().includes(sl))

        if (!matchGlobal) return false

        if (advancedFilters.title && !e.title.toLowerCase().includes(advancedFilters.title.toLowerCase())) return false
        if (advancedFilters.username && !e.username.toLowerCase().includes(advancedFilters.username.toLowerCase())) return false
        if (advancedFilters.email && !e.email.toLowerCase().includes(advancedFilters.email.toLowerCase())) return false
        if (advancedFilters.notes && !(e.notes || '').toLowerCase().includes(advancedFilters.notes.toLowerCase())) return false

        if (advancedFilters.createdRange) {
            const [start, end] = advancedFilters.createdRange
            if (e.created_at < start || e.created_at > end) return false
        }

        if (advancedFilters.updatedRange) {
            const [start, end] = advancedFilters.updatedRange
            if (e.updated_at < start || e.updated_at > end) return false
        }

        return true
    })

    const filterContent = (
        <div style={{ width: 300, padding: 8 }}>
            <Form layout="vertical" size="small">
                <Form.Item label={t('vault.filter_title')} style={{ marginBottom: 12 }}>
                    <Input
                        value={advancedFilters.title}
                        onChange={e => setAdvancedFilters(prev => ({ ...prev, title: e.target.value }))}
                        allowClear
                    />
                </Form.Item>
                <Form.Item label={t('vault.filter_username')} style={{ marginBottom: 12 }}>
                    <Input
                        value={advancedFilters.username}
                        onChange={e => setAdvancedFilters(prev => ({ ...prev, username: e.target.value }))}
                        allowClear
                    />
                </Form.Item>
                <Form.Item label={t('vault.filter_email')} style={{ marginBottom: 12 }}>
                    <Input
                        value={advancedFilters.email}
                        onChange={e => setAdvancedFilters(prev => ({ ...prev, email: e.target.value }))}
                        allowClear
                    />
                </Form.Item>
                <Form.Item label={t('vault.filter_notes')} style={{ marginBottom: 12 }}>
                    <Input
                        value={advancedFilters.notes}
                        onChange={e => setAdvancedFilters(prev => ({ ...prev, notes: e.target.value }))}
                        allowClear
                    />
                </Form.Item>
                <Form.Item label={t('vault.filter_created')} style={{ marginBottom: 12 }}>
                    <DatePicker.RangePicker
                        style={{ width: '100%' }}
                        onChange={(dates: any) => {
                            if (dates && dates[0] && dates[1]) {
                                setAdvancedFilters(prev => ({ ...prev, createdRange: [dates[0].startOf('day').unix(), dates[1].endOf('day').unix()] }))
                            } else {
                                setAdvancedFilters(prev => ({ ...prev, createdRange: null }))
                            }
                        }}
                    />
                </Form.Item>
                <Form.Item label={t('vault.filter_updated')} style={{ marginBottom: 16 }}>
                    <DatePicker.RangePicker
                        style={{ width: '100%' }}
                        onChange={(dates: any) => {
                            if (dates && dates[0] && dates[1]) {
                                setAdvancedFilters(prev => ({ ...prev, updatedRange: [dates[0].startOf('day').unix(), dates[1].endOf('day').unix()] }))
                            } else {
                                setAdvancedFilters(prev => ({ ...prev, updatedRange: null }))
                            }
                        }}
                    />
                </Form.Item>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <Button icon={<UndoOutlined />} onClick={resetFilters}>
                        {t('vault.filter_reset')}
                    </Button>
                    <Button type="primary" onClick={() => setPopoverOpen(false)}>
                        {t('vault.filter_apply')}
                    </Button>
                </div>
            </Form>
        </div>
    )

    const hasActiveFilters =
        advancedFilters.title ||
        advancedFilters.username ||
        advancedFilters.email ||
        advancedFilters.notes ||
        advancedFilters.createdRange ||
        advancedFilters.updatedRange;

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
                    <Popover
                        content={filterContent}
                        title={t('vault.filter_advanced')}
                        trigger="click"
                        open={popoverOpen}
                        onOpenChange={setPopoverOpen}
                        placement="bottomRight"
                    >
                        <Button
                            type="text"
                            icon={<FilterOutlined />}
                            style={{
                                color: hasActiveFilters ? 'var(--text-primary)' : 'var(--text-secondary)',
                                fontSize: '18px',
                                background: hasActiveFilters ? 'rgba(99, 102, 241, 0.1)' : 'transparent'
                            }}
                        />
                    </Popover>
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
