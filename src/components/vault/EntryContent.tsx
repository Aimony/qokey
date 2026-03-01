import { Typography, Space, Tag } from 'antd'
import { UserOutlined, KeyOutlined, FolderOutlined } from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useTranslation } from 'react-i18next'
import { CopyFieldRow } from './CopyFieldRow'
import { EntryDetail, VaultFolder } from '../../types'

const { Title } = Typography

const getInitial = (title: string) => title.charAt(0).toUpperCase()

const formatDate = (ts: number) => {
  const d = new Date(ts * 1000)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const minute = String(d.getMinutes()).padStart(2, '0')
  const second = String(d.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

interface EntryContentProps {
  entry: EntryDetail
  folders: VaultFolder[]
}

export function EntryContent({ entry, folders }: EntryContentProps) {
  const { t } = useTranslation()
  const folder = folders.find((f) => f.id === entry.folder_id)

  return (
    <div className="vd-content">
      {/* Header: icon, title, folder tag, url */}
      <div className="vd-header">
        <div
          className="vd-huge-icon"
          style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)' }}
        >
          <span>{getInitial(entry.title)}</span>
        </div>
        <Title
          level={2}
          style={{ color: 'var(--text-primary)', margin: '16px 0 8px', fontWeight: 600 }}
        >
          {entry.title}
        </Title>
        {folder && (
          <Space style={{ marginBottom: '12px' }}>
            <Tag
              icon={<FolderOutlined />}
              bordered={false}
              style={{
                background: folder.color ? `${folder.color}15` : 'var(--bg-secondary)',
                color: folder.color || 'var(--text-secondary)',
                borderRadius: '4px'
              }}
            >
              {folder.name}
            </Tag>
          </Space>
        )}
        {entry.url && (
          <a href={entry.url} target="_blank" rel="noopener noreferrer" className="vd-link">
            {entry.url}
          </a>
        )}
      </div>

      {/* Fields */}
      <div style={{ marginTop: '48px' }}>
        <CopyFieldRow
          label={t('detail.lbl_user')}
          value={entry.username}
          icon={<UserOutlined style={{ color: 'var(--text-muted)' }} />}
          fieldKey="username"
        />
        <CopyFieldRow
          label={t('detail.lbl_email', 'Email')}
          value={entry.email}
          icon={<UserOutlined style={{ color: 'var(--text-muted)' }} />}
          fieldKey="email"
        />
        <CopyFieldRow
          label={t('detail.lbl_pwd')}
          value={entry.password}
          icon={<KeyOutlined style={{ color: 'var(--accent-primary)' }} />}
          fieldKey="password"
          secret
        />

        {entry.notes && (
          <div className="vd-field-group">
            <div className="vd-label">{t('detail.lbl_notes')}</div>
            <div className="vd-notes-box">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{entry.notes}</ReactMarkdown>
            </div>
          </div>
        )}

        <div className="vd-timestamps">
          <span>
            {t('detail.lbl_created')}: {formatDate(entry.created_at)}
          </span>
          <span>
            {t('detail.lbl_modified')}: {formatDate(entry.updated_at)}
          </span>
        </div>
      </div>
    </div>
  )
}
