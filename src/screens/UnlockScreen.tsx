import { useState, useEffect, useRef, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { useTranslation } from 'react-i18next'
import {
  SafetyOutlined,
  LockFilled,
  BulbFilled,
  BulbOutlined,
  DesktopOutlined,
  WarningFilled
} from '@ant-design/icons'
import { Button } from 'antd'
import { VirtualKeyboard } from '../components/VirtualKeyboard'
import { useTheme } from '../contexts/ThemeContext'
import './UnlockScreen.css'

interface UnlockScreenProps {
  vaultExists: boolean
  onUnlocked: () => void
}

interface UnlockStatus {
  failed_attempts: number
  attempts_remaining: number
  frozen_secs: number
  max_attempts: number
}

/** 将秒数格式化为 MM:SS */
function formatCountdown(secs: number): string {
  if (secs >= 3600) {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function UnlockScreen({ vaultExists, onUnlocked }: UnlockScreenProps) {
  const { t, i18n } = useTranslation()
  const { theme, toggleTheme } = useTheme()
  const [error, setError] = useState('')

  const [confirmMode, setConfirmMode] = useState(false)
  const [firstPassword, setFirstPassword] = useState<Uint8Array | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // ── 限流状态 ──────────────────────────────────────────────────────
  const MAX_ATTEMPTS = 10
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [frozenSecs, setFrozenSecs] = useState(0)
  const [frozenAnimKey, setFrozenAnimKey] = useState(0) // 触发抖动动画
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const isFrozen = frozenSecs > 0
  const attemptsRemaining = Math.max(0, MAX_ATTEMPTS - failedAttempts)

  /** 启动前端倒计时 */
  const startCountdown = useCallback((secs: number) => {
    if (countdownRef.current) clearInterval(countdownRef.current)
    setFrozenSecs(secs)
    setFrozenAnimKey((k) => k + 1)
    countdownRef.current = setInterval(() => {
      setFrozenSecs((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!)
          countdownRef.current = null
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [])

  /** 初始化时从后端同步限流状态（防止进程复用场景） */
  useEffect(() => {
    if (!vaultExists) return
    invoke<UnlockStatus>('get_unlock_status')
      .then((status) => {
        setFailedAttempts(status.failed_attempts)
        if (status.frozen_secs > 0) {
          startCountdown(status.frozen_secs)
        }
      })
      .catch(() => {
        /* 忽略 */
      })
  }, [vaultExists, startCountdown])

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current)
    }
  }, [])

  const handleSubmit = async (passwordBytes: Uint8Array) => {
    if (isFrozen) return
    setError('')
    setIsSubmitting(true)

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
        // 成功：重置前端计数
        setFailedAttempts(0)
        setFrozenSecs(0)
      }
      onUnlocked()
    } catch (e: any) {
      crypto.getRandomValues(passwordBytes)
      if (firstPassword) crypto.getRandomValues(firstPassword)

      if (vaultExists) {
        const errStr: string = typeof e === 'string' ? e : e.message || ''

        if (errStr.startsWith('frozen:')) {
          // 后端返回冻结状态
          const secs = parseInt(errStr.split(':')[1], 10) || 30
          setFailedAttempts((prev) => {
            const next = prev + 1
            return next
          })
          startCountdown(secs)
          setError('') // 冻结时不显示普通错误，显示冻结 overlay
        } else {
          setFailedAttempts((prev) => prev + 1)
          setFrozenAnimKey((k) => k + 1) // 触发次数抖动
          if (errStr.includes('invalid password')) {
            setError(t('unlock.error_incorrect'))
          } else {
            setError(errStr || 'An error occurred')
          }
        }
      } else {
        setConfirmMode(false)
        setFirstPassword(null)
        const errStr: string = typeof e === 'string' ? e : e.message || ''
        if (errStr.includes('invalid password')) {
          setError(t('unlock.error_incorrect'))
        } else {
          setError(errStr || 'An error occurred')
        }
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

  /** 根据剩余次数返回颜色级别 */
  const attemptsColorClass =
    attemptsRemaining <= 2
      ? 'us-attempts-danger'
      : attemptsRemaining <= 5
        ? 'us-attempts-warning'
        : 'us-attempts-safe'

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
          <div className={`us-lock-circle ${isFrozen ? 'us-lock-frozen' : ''}`}>
            {isFrozen ? (
              <WarningFilled className="us-lock-icon us-lock-icon-frozen" />
            ) : (
              <LockFilled className="us-lock-icon" />
            )}
          </div>

          <h1 className="us-title">
            {isFrozen
              ? t('unlock.frozen_title', '账户已锁定')
              : !vaultExists
                ? confirmMode
                  ? t('unlock.init_confirm_title')
                  : t('unlock.init_title')
                : t('unlock.title')}
          </h1>
          <p className="us-subtitle">{t('unlock.subtitle')}</p>

          <div
            className={`us-status-card ${error ? 'us-status-error' : ''} ${isFrozen ? 'us-status-frozen' : ''}`}
          >
            <div className="us-status-left">
              <SafetyOutlined className="us-status-icon" />
              <div className="us-status-info">
                <div className="us-status-title">
                  {isFrozen
                    ? t('unlock.status_frozen', '账户已冻结')
                    : error
                      ? t('unlock.status_error')
                      : !vaultExists
                        ? t('unlock.status_setup')
                        : t('unlock.status_locked')}
                </div>
                <div className="us-status-desc">
                  {isFrozen
                    ? t('unlock.frozen_desc', '多次输入错误密码，请稍后再试')
                    : error
                      ? error
                      : t('unlock.status_desc')}
                </div>
              </div>
            </div>
            <div className="us-status-right" />
          </div>

          <div className="us-form">
            <div className="us-input-group">
              <label>{t('unlock.password')}</label>

              <div className="us-keyboard-wrapper">
                {/* 冻结覆盖层 */}
                {isFrozen && (
                  <div className="us-freeze-overlay" key={frozenAnimKey}>
                    <div className="us-freeze-icon">🔒</div>
                    <div className="us-freeze-countdown">{formatCountdown(frozenSecs)}</div>
                    <div className="us-freeze-hint">
                      {t('unlock.frozen_wait', '请等待后继续尝试')}
                    </div>
                  </div>
                )}

                <VirtualKeyboard
                  onSubmit={handleSubmit}
                  onCancel={confirmMode ? handleCancelConfirm : undefined}
                  loading={isSubmitting}
                  disabled={isFrozen}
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
                        <div
                          key={frozenAnimKey}
                          className={`us-attempts ${attemptsColorClass} ${failedAttempts > 0 ? 'us-attempts-bump' : ''}`}
                        >
                          {t('unlock.attempts_left')}
                          <span className="us-attempts-count">{attemptsRemaining}</span>
                          {attemptsRemaining <= 2 && (
                            <span className="us-attempts-warn-icon">⚠️</span>
                          )}
                        </div>
                      </div>
                    )
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
