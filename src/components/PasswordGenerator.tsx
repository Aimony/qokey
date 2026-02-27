import { useState, useCallback, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import {
  Modal,
  Slider,
  Checkbox,
  Button,
  Input,
  Space,
  Typography,
  Progress,
  message,
  Grid
} from 'antd'
import { useTranslation } from 'react-i18next'
import { CopyOutlined, CheckOutlined, ReloadOutlined } from '@ant-design/icons'

const { Text } = Typography

interface PasswordGeneratorProps {
  onUse?: (password: string) => void
  onClose: () => void
}

export function PasswordGenerator({ onUse, onClose }: PasswordGeneratorProps) {
  const { t } = useTranslation()
  const { useBreakpoint } = Grid
  const screens = useBreakpoint()
  const isMobile = !screens.md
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
        } catch {}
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
    <Modal
      title={t('generator.title')}
      open={true}
      onCancel={onClose}
      footer={null}
      centered
      width={isMobile ? '92%' : 480}
      styles={{
        mask: { backdropFilter: 'blur(4px)' },
        body: { padding: isMobile ? '12px 16px' : '20px 24px' }
      }}
    >
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* Password Display & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Space.Compact style={{ width: '100%', height: 52 }}>
            <Input
              value={password}
              readOnly
              placeholder={t('generator.ph_click')}
              style={{
                fontFamily: 'monospace',
                fontSize: '1.4rem',
                textAlign: 'center',
                letterSpacing: '1px'
              }}
            />
            <Button
              style={{ height: '100%', width: 56 }}
              icon={
                copied ? (
                  <CheckOutlined style={{ fontSize: 18 }} />
                ) : (
                  <CopyOutlined style={{ fontSize: 18 }} />
                )
              }
              onClick={handleCopy}
              disabled={!password}
            />
            <Button
              style={{ height: '100%', width: 56 }}
              icon={<ReloadOutlined style={{ fontSize: 18 }} />}
              onClick={generate}
            />
          </Space.Compact>

          {password && (
            <div style={{ visibility: password ? 'visible' : 'hidden' }}>
              <Progress
                percent={strength.pct}
                strokeColor={strength.color}
                showInfo={false}
                size="small"
                status="active"
                style={{ margin: 0, padding: 0 }}
              />
              <Text
                style={{
                  color: strength.color,
                  display: 'block',
                  textAlign: 'right',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  marginTop: 6
                }}
              >
                {strength.label}
              </Text>
            </div>
          )}
        </div>

        {/* Length Controls */}
        <div style={{ marginTop: '-8px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8
            }}
          >
            <Text style={{ fontSize: '1rem' }}>{t('generator.length')}</Text>
            <Text strong style={{ fontSize: '1.1rem' }}>
              {length}
            </Text>
          </div>
          <Slider
            min={8}
            max={64}
            value={length}
            onChange={setLength}
            tooltip={{ formatter: null }}
          />
        </div>

        {/* Options */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px 24px',
            marginTop: '8px'
          }}
        >
          <Checkbox checked={lowercase} onChange={(e) => setLowercase(e.target.checked)}>
            <span style={{ fontSize: '0.95rem' }}>{t('generator.lower')}</span>
          </Checkbox>
          <Checkbox checked={uppercase} onChange={(e) => setUppercase(e.target.checked)}>
            <span style={{ fontSize: '0.95rem' }}>{t('generator.upper')}</span>
          </Checkbox>
          <Checkbox checked={digits} onChange={(e) => setDigits(e.target.checked)}>
            <span style={{ fontSize: '0.95rem' }}>{t('generator.digits')}</span>
          </Checkbox>
          <Checkbox checked={symbols} onChange={(e) => setSymbols(e.target.checked)}>
            <span style={{ fontSize: '0.95rem' }}>{t('generator.symbols')}</span>
          </Checkbox>
        </div>

        {/* Footer Actions */}
        <div
          style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}
        >
          <Button size="large" onClick={onClose} style={{ minWidth: 80 }}>
            {t('generator.btn_cancel')}
          </Button>
          {onUse ? (
            <Button
              type="primary"
              size="large"
              onClick={handleUse}
              disabled={!password}
              style={{ minWidth: 100 }}
            >
              {t('generator.btn_use')}
            </Button>
          ) : (
            <Button type="primary" size="large" onClick={generate} style={{ minWidth: 100 }}>
              {t('generator.btn_regen')}
            </Button>
          )}
        </div>
      </Space>
    </Modal>
  )
}
