import { useState, ReactNode } from 'react'
import { Button, Space } from 'antd'
import { message } from 'antd'
import { CopyOutlined, CheckOutlined, EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'

interface CopyFieldRowProps {
  label: string
  value: string | null
  icon: ReactNode
  fieldKey: string
  /** 渲染为密码字段（带显示/隐藏切换和强度指示器） */
  secret?: boolean
}

export function CopyFieldRow({ label, value, icon, fieldKey, secret = false }: CopyFieldRowProps) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const [visible, setVisible] = useState(false)

  const handleCopy = async () => {
    if (!value) return
    await navigator.clipboard.writeText(value)
    setCopied(true)
    message.success(t('detail.copied').replace('{{field}}', fieldKey))
    setTimeout(() => setCopied(false), 2000)
    setTimeout(async () => {
      try {
        await navigator.clipboard.writeText('')
      } catch {}
    }, 30000)
  }

  const displayValue = secret && !visible ? '•'.repeat(16) : value || t('detail.fallback_empty')

  return (
    <div className="vd-field-group">
      <div className="vd-label">{label}</div>
      <div className="vd-input-box">
        <span style={{ marginRight: '12px' }}>{icon}</span>
        <span
          className="vd-input-text"
          style={
            secret
              ? {
                  fontFamily: visible ? 'inherit' : 'monospace',
                  letterSpacing: visible ? 'normal' : '2px'
                }
              : undefined
          }
        >
          {displayValue}
        </span>
        <Space>
          {secret && (
            <Button
              type="text"
              icon={visible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
              onClick={() => setVisible(!visible)}
              className="vd-copy-btn"
            />
          )}
          {value && (
            <Button
              type="text"
              icon={
                copied ? (
                  <CheckOutlined style={{ color: 'var(--accent-green)' }} />
                ) : (
                  <CopyOutlined />
                )
              }
              onClick={handleCopy}
              className="vd-copy-btn"
            />
          )}
        </Space>
      </div>
      {secret && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
          <div style={{ display: 'flex', gap: '4px', flex: 1, maxWidth: '120px' }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  height: '4px',
                  flex: 1,
                  background: 'var(--accent-green)',
                  borderRadius: '2px'
                }}
              />
            ))}
            <div
              style={{
                height: '4px',
                flex: 1,
                background: 'var(--border-default)',
                borderRadius: '2px'
              }}
            />
          </div>
          <span style={{ color: 'var(--accent-green)', fontSize: '12px', fontWeight: 500 }}>
            {t('detail.strong_indicator')}
          </span>
        </div>
      )}
    </div>
  )
}
