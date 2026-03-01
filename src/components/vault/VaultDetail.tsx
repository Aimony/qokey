import { Button, Space } from 'antd'
import {
  EditOutlined,
  DeleteOutlined,
  StarOutlined,
  StarFilled,
  ReloadOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { EntryContent } from './EntryContent'
import { EntryDetail, VaultFolder } from '../../types'

interface VaultDetailProps {
  entry: EntryDetail | null
  folders: VaultFolder[]
  isActive?: boolean
  onEdit: () => void
  onDelete: (id: string) => void
  onFavoriteToggle: (id: string) => void
  onRestore: (id: string) => void
  onBack?: () => void
}

export function VaultDetail({
  entry,
  folders,
  isActive,
  onEdit,
  onDelete,
  onFavoriteToggle,
  onRestore,
  onBack
}: VaultDetailProps) {
  const { t } = useTranslation()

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
    <div
      className={`vault-detail-col ${isActive !== false ? 'active' : ''}`}
      data-tauri-drag-region
    >
      {/* Top Bar */}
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
            icon={
              entry.favorite ? (
                <StarFilled style={{ color: 'var(--accent-amber)' }} />
              ) : (
                <StarOutlined />
              )
            }
            onClick={() => onFavoriteToggle(entry.id)}
            style={{ color: entry.favorite ? 'var(--accent-amber)' : 'var(--text-secondary)' }}
          />
          {!entry.trash && (
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={onEdit}
              style={{ color: 'var(--text-secondary)' }}
            >
              {t('detail.btn_edit')}
            </Button>
          )}
          {entry.trash && (
            <Button
              type="text"
              icon={<ReloadOutlined />}
              onClick={() => onRestore(entry.id)}
              style={{ color: 'var(--accent-green)' }}
            >
              {t('detail.btn_restore')}
            </Button>
          )}
          <Button
            type="text"
            icon={<DeleteOutlined />}
            onClick={() => onDelete(entry.id)}
            style={{ color: 'var(--accent-red)' }}
          >
            {entry.trash ? t('detail.btn_delete_perm') : t('detail.btn_trash')}
          </Button>
        </Space>
      </div>

      <div className="vd-scrollable">
        <EntryContent entry={entry} folders={folders} />
      </div>
    </div>
  )
}
