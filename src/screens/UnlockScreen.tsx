import { useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import {
  SafetyOutlined,
  LockFilled,
  BulbFilled,
  BulbOutlined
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
    await new Promise(resolve => setTimeout(resolve, 500))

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
          setError('Passwords do not match. Try again.')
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
        setAttempts(prev => Math.max(0, prev - 1))
      }
      if (typeof e === 'string' && e.includes('invalid password')) {
        setError('Incorrect master password')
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
      <header className="us-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '0 2rem' }}>
        <div className="us-brand">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L15 9H22L16 14L18 21L12 17L6 21L8 14L2 9H9L12 2Z" fill="#3B82F6" />
            <path d="M12 22V17M12 2V9M2 9H9M22 9H15M6 21L10 16M18 21L14 16M18 3L14 8M6 3L10 8" stroke="#1E3A8A" strokeWidth="1" />
          </svg>
          <span className="us-brand-text">Qokey</span>
        </div>
        <Button
          type="text"
          icon={theme === 'light' ? <BulbFilled /> : <BulbOutlined />}
          onClick={toggleTheme}
          style={{ color: 'var(--text-secondary)' }}
          title="Toggle Theme"
        />
      </header>

      {/* ── Main content ── */}
      <main className="us-main">
        <div className="us-unlock-box">
          <div className="us-lock-circle">
            <LockFilled style={{ fontSize: '24px', color: '#94A3B8' }} />
          </div>

          <h1 className="us-title">
            {!vaultExists ? (confirmMode ? 'Confirm Master Password' : 'Setup Your Vault') : 'Unlock Your Vault'}
          </h1>
          <p className="us-subtitle">Zero-Knowledge Architecture</p>

          <div className={`us-status-card ${error ? 'us-status-error' : ''}`}>
            <div className="us-status-left">
              <SafetyOutlined className="us-status-icon" />
              <div className="us-status-info">
                <div className="us-status-title">
                  {error ? 'ERROR' : (!vaultExists ? 'VAULT SETUP' : 'VAULT LOCKED')}
                </div>
                <div className="us-status-desc">
                  {error ? error : 'AES-256-GCM Encrypted'}
                </div>
              </div>
            </div>
            <div className="us-status-right">
              {vaultExists && <span className="us-scan-link">Scan Key File?</span>}
            </div>
          </div>

          <div className="us-form">
            <div className="us-input-group">
              <label>Master Password</label>

              {vaultExists && (
                <div className="us-attempts">
                  Attempts remaining: <span>{attempts}</span>
                </div>
              )}

              <VirtualKeyboard
                onSubmit={handleSubmit}
                onCancel={confirmMode ? handleCancelConfirm : undefined}
                loading={isSubmitting}
                submitLabel={
                  !vaultExists ? (confirmMode ? 'Confirm & Initialize' : 'Initialize New Vault') : 'Decrypt Vault'
                }
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
