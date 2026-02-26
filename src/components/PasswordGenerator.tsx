import { useState, useCallback, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { Modal, Slider, Checkbox, Button, Input, Space, Typography, Progress, message } from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyOutlined, CheckOutlined, ReloadOutlined } from '@ant-design/icons'

const { Text } = Typography

interface PasswordGeneratorProps {
  onUse?: (password: string) => void
  onClose: () => void
}

export function PasswordGenerator({ onUse, onClose }: PasswordGeneratorProps) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [length, setLength] = useState(20)
  const [uppercase, setUppercase] = useState(true)
  const [lowercase, setLowercase] = useState(true)
  const [digits, setDigits] = useState(true)
  const [symbols, setSymbols] = useState(true)
  const [copied, setCopied] = useState(false)

  const generate = useCallback(async () => {
    try {
      const result = await invoke<string>('generate_password', {
        length,
        useUppercase: uppercase,
        useLowercase: lowercase,
        useDigits: digits,
        useSymbols: symbols
      })
      setPassword(result)
      setCopied(false)
    } catch (e: any) {
      console.error('Generate error:', e)
      message.error(t('generator.msg_failed'))
    }
  }, [length, uppercase, lowercase, digits, symbols, t])

  // Initial generate
  useEffect(() => {
    generate()
  }, [])

  const handleCopy = async () => {
    if (password) {
      await navigator.clipboard.writeText(password)
      setCopied(true)
      message.success(t('generator.msg_copied'))
      // Auto-clear clipboard after 30 seconds
      setTimeout(async () => {
        try {
          await navigator.clipboard.writeText('')
        } catch { }
      }, 30000)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleUse = () => {
    if (password && onUse) {
      onUse(password)
    }
  }

  // Strength calculation
  const getStrength = () => {
    let pool = 0
    if (lowercase) pool += 26
    if (uppercase) pool += 26
    if (digits) pool += 10
    if (symbols) pool += 26
    const entropy = length * Math.log2(pool || 1)
    if (entropy < 40) return { label: t('generator.weak'), color: '#ff4d4f', pct: 25 }
    if (entropy < 60) return { label: t('generator.fair'), color: '#faad14', pct: 50 }
    if (entropy < 80) return { label: t('generator.strong'), color: '#52c41a', pct: 75 }
    return { label: t('generator.very_strong'), color: '#52c41a', pct: 100 }
  }

  const strength = getStrength()

  return (
    <Modal title={t('generator.title')} open={true} onCancel={onClose} footer={null} centered>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Space.Compact style={{ width: '100%' }}>
          <Input
            value={password}
            readOnly
            size="large"
            placeholder={t('generator.ph_click')}
            style={{ fontFamily: 'monospace', fontSize: '1.2rem', textAlign: 'center' }}
          />
          <Button
            size="large"
            icon={copied ? <CheckOutlined /> : <CopyOutlined />}
            onClick={handleCopy}
            disabled={!password}
          />
          <Button size="large" icon={<ReloadOutlined />} onClick={generate} />
        </Space.Compact>

        {password && (
          <div>
            <Progress
              percent={strength.pct}
              strokeColor={strength.color}
              showInfo={false}
              size="small"
            />
            <Text
              style={{
                color: strength.color,
                display: 'block',
                textAlign: 'right',
                fontSize: '0.8rem',
                marginTop: 4
              }}
            >
              {strength.label}
            </Text>
          </div>
        )}

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text>{t('generator.length')}</Text>
            <Text strong>{length}</Text>
          </div>
          <Slider min={8} max={64} value={length} onChange={setLength} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <Checkbox checked={lowercase} onChange={(e) => setLowercase(e.target.checked)}>
            {t('generator.lower')}
          </Checkbox>
          <Checkbox checked={uppercase} onChange={(e) => setUppercase(e.target.checked)}>
            {t('generator.upper')}
          </Checkbox>
          <Checkbox checked={digits} onChange={(e) => setDigits(e.target.checked)}>
            {t('generator.digits')}
          </Checkbox>
          <Checkbox checked={symbols} onChange={(e) => setSymbols(e.target.checked)}>
            {t('generator.symbols')}
          </Checkbox>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
          <Button size="large" onClick={onClose}>
            {t('generator.btn_cancel')}
          </Button>
          {onUse ? (
            <Button type="primary" size="large" onClick={handleUse} disabled={!password}>
              {t('generator.btn_use')}
            </Button>
          ) : (
            <Button type="primary" size="large" onClick={generate}>
              {t('generator.btn_regen')}
            </Button>
          )}
        </div>
      </Space>
    </Modal>
  )
}
