import { useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { useTranslation } from 'react-i18next'
import {
  SafetyOutlined,
  LockFilled,
  BulbFilled,
  BulbOutlined,
  DesktopOutlined
} from '@ant-design/icons'
import { Button } from 'antd'
import { VirtualKeyboard } from '../components/VirtualKeyboard'
import { useTheme } from '../contexts/ThemeContext'
import './UnlockScreen.css'

interface UnlockScreenProps {
  vaultExists: boolean
  onUnlocked: () => void
}

export function UnlockScreen({ vaultExists, onUnlocked }: UnlockScreenProps) {
  const { t, i18n } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const [error, setError] = useState('')

  const [confirmMode, setConfirmMode] = useState(false)
  const [firstPassword, setFirstPassword] = useState<Uint8Array | null>(null)
  const [attempts, setAttempts] = useState(5)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (passwordBytes: Uint8Array) => {
    setError('')
    setIsSubmitting(true)

    // 强制显示一段时间的加载动画
    await new Promise((resolve) => setTimeout(resolve, 500))

    try {
      if (!vaultExists) {
        if (!confirmMode) {
          setFirstPassword(passwordBytes)
          setConfirmMode(true)
          return
        }

        if (
          !firstPassword ||
          firstPassword.length !== passwordBytes.length ||
          !firstPassword.every((v, i) => v === passwordBytes[i])
        ) {
          setError(t('unlock.error_mismatch'))
          setConfirmMode(false)
          setFirstPassword(null)
          crypto.getRandomValues(passwordBytes)
          if (firstPassword) crypto.getRandomValues(firstPassword)
          return
        }

        await invoke('create_vault', { password: Array.from(passwordBytes) })
        crypto.getRandomValues(passwordBytes)
        crypto.getRandomValues(firstPassword)
        setFirstPassword(null)
      } else {
        await invoke('unlock_vault', { password: Array.from(passwordBytes) })
        crypto.getRandomValues(passwordBytes)
      }
      onUnlocked()
    } catch (e: any) {
      crypto.getRandomValues(passwordBytes)
      if (firstPassword) crypto.getRandomValues(firstPassword)

      if (vaultExists) {
        setAttempts((prev) => Math.max(0, prev - 1))
      }
      if (typeof e === 'string' && e.includes('invalid password')) {
        setError(t('unlock.error_incorrect'))
      } else {
        setError(typeof e === 'string' ? e : e.message || 'An error occurred')
      }
      setConfirmMode(false)
      setFirstPassword(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelConfirm = () => {
    setConfirmMode(false)
    if (firstPassword) {
      crypto.getRandomValues(firstPassword)
      setFirstPassword(null)
    }
  }

  return (
    <div className="us-container">
      {/* ── Header ── */}
      <header className="us-header">
        <div className="us-brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L15 9H22L16 14L18 21L12 17L6 21L8 14L2 9H9L12 2Z" fill="#3B82F6" />
            <path
              d="M12 22V17M12 2V9M2 9H9M22 9H15M6 21L10 16M18 21L14 16M18 3L14 8M6 3L10 8"
              stroke="#1E3A8A"
              strokeWidth="1"
            />
          </svg>
          <span className="us-brand-text">Qokey</span>
        </div>
        <div className="us-header-actions">
          <Button
            type="text"
            className="us-action-btn"
            onClick={() => i18n.changeLanguage(i18n.language.startsWith('zh') ? 'en' : 'zh')}
            title={t('common.language')}
          >
            {i18n.language.startsWith('zh') ? 'EN' : '中'}
          </Button>
          <Button
            type="text"
            className="us-action-btn"
            icon={
              theme === 'light' ? (
                <BulbFilled />
              ) : theme === 'dark' ? (
                <BulbOutlined />
              ) : (
                <DesktopOutlined />
              )
            }
            onClick={toggleTheme}
            title="Toggle Theme"
          />
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="us-main">
        <div className="us-unlock-box">
          <div className="us-lock-circle">
            <LockFilled className="us-lock-icon" />
          </div>

          <h1 className="us-title">
            {!vaultExists
              ? confirmMode
                ? t('unlock.init_confirm_title')
                : t('unlock.init_title')
              : t('unlock.title')}
          </h1>
          <p className="us-subtitle">{t('unlock.subtitle')}</p>

          <div className={`us-status-card ${error ? 'us-status-error' : ''}`}>
            <div className="us-status-left">
              <SafetyOutlined className="us-status-icon" />
              <div className="us-status-info">
                <div className="us-status-title">
                  {error
                    ? t('unlock.status_error')
                    : !vaultExists
                      ? t('unlock.status_setup')
                      : t('unlock.status_locked')}
                </div>
                <div className="us-status-desc">{error ? error : t('unlock.status_desc')}</div>
              </div>
            </div>
            <div className="us-status-right">
              {/* Scan link moved below input box */}
            </div>
          </div>

          <div className="us-form">
            <div className="us-input-group">
              <label>{t('unlock.password')}</label>

              <VirtualKeyboard
                onSubmit={handleSubmit}
                onCancel={confirmMode ? handleCancelConfirm : undefined}
                loading={isSubmitting}
                submitLabel={
                  !vaultExists
                    ? confirmMode
                      ? t('unlock.init_confirm_button')
                      : t('unlock.init_button')
                    : t('unlock.unlock_button')
                }
                extraBelowDisplay={
                  vaultExists && (
                    <div className="us-form-meta">
                      <div className="us-attempts us-attempts-warning">
                        {t('unlock.attempts_left')}
                        <span>{attempts}</span>
                      </div>
                    </div>
                  )
                }
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
