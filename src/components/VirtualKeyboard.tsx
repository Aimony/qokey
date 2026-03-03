import { useRef, useState, useCallback, useEffect } from 'react'
import { EyeOutlined, EyeInvisibleOutlined, SafetyOutlined } from '@ant-design/icons'
import './VirtualKeyboard.css'
import { AlphaLayer } from './keyboard/AlphaLayer'
import { DigitsLayer } from './keyboard/DigitsLayer'
import { SymbolsLayer } from './keyboard/SymbolsLayer'
import { VkBottomRow } from './keyboard/VkBottomRow'

interface VirtualKeyboardProps {
  onSubmit: (passwordBytes: Uint8Array) => void
  onCancel?: () => void
  submitLabel?: string
  loading?: boolean
  disabled?: boolean
  extraBelowDisplay?: React.ReactNode
}

const ALPHA_KEYS_QWERTY = [
  'q',
  'w',
  'e',
  'r',
  't',
  'y',
  'u',
  'i',
  'o',
  'p',
  'a',
  's',
  'd',
  'f',
  'g',
  'h',
  'j',
  'k',
  'l',
  'z',
  'x',
  'c',
  'v',
  'b',
  'n',
  'm'
]
const DIGIT_KEYS_PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const SYMBOL_KEYS_STD = [
  '!',
  '@',
  '#',
  '$',
  '%',
  '^',
  '&',
  '*',
  '(',
  ')',
  '-',
  '_',
  '=',
  '+',
  '[',
  ']',
  '{',
  '}',
  ';',
  ':',
  "'",
  '"',
  ',',
  '.',
  '/',
  '?'
]

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr]
  const buf = new Uint32Array(shuffled.length)
  crypto.getRandomValues(buf)
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = buf[i] % (i + 1)
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function VirtualKeyboard({
  onSubmit,
  onCancel,
  submitLabel = 'Unlock',
  loading = false,
  disabled = false,
  extraBelowDisplay
}: VirtualKeyboardProps) {
  const bufferRef = useRef<number[]>([])
  const [length, setLength] = useState(0)
  const [alphaKeys, setAlphaKeys] = useState<string[]>(ALPHA_KEYS_QWERTY)
  const [digitKeys, setDigitKeys] = useState<string[]>(DIGIT_KEYS_PAD)
  const [symbolKeys, setSymbolKeys] = useState<string[]>(SYMBOL_KEYS_STD)
  const [shiftActive, setShiftActive] = useState(false)
  const [activeLayer, setActiveLayer] = useState<'alpha' | 'digits' | 'symbols'>('alpha')
  const [showPassword, setShowPassword] = useState(false)

  const reshuffleAll = useCallback(() => {
    setAlphaKeys(shuffleArray(ALPHA_KEYS_QWERTY))
    setDigitKeys(shuffleArray(DIGIT_KEYS_PAD))
    setSymbolKeys(shuffleArray(SYMBOL_KEYS_STD))
  }, [])

  const resetToStandard = useCallback(() => {
    setAlphaKeys(ALPHA_KEYS_QWERTY)
    setDigitKeys(DIGIT_KEYS_PAD)
    setSymbolKeys(SYMBOL_KEYS_STD)
  }, [])

  useEffect(() => {
    resetToStandard()
  }, [resetToStandard])

  const handleKeyPress = (char: string) => {
    if (disabled) return
    const c = shiftActive ? char.toUpperCase() : char
    bufferRef.current.push(c.charCodeAt(0))
    setLength(bufferRef.current.length)
  }

  const handleBackspace = () => {
    if (disabled) return
    if (bufferRef.current.length > 0) {
      bufferRef.current.pop()
      setLength(bufferRef.current.length)
    }
  }

  const handleClear = () => {
    if (disabled) return
    for (let i = 0; i < bufferRef.current.length; i++) bufferRef.current[i] = 0
    bufferRef.current.length = 0
    setLength(0)
  }

  const handleSubmit = () => {
    if (disabled || bufferRef.current.length === 0) return
    const arr = new Uint8Array(bufferRef.current)
    for (let i = 0; i < bufferRef.current.length; i++) bufferRef.current[i] = 0
    bufferRef.current.length = 0
    setLength(0)
    onSubmit(arr)
    reshuffleAll()
  }

  return (
    <div className="vk-container">
      {/* Password length indicator */}
      <div className="vk-display">
        <div className="vk-dots">
          {length === 0 ? (
            <span className="vk-placeholder">Tap keys to enter password</span>
          ) : showPassword ? (
            <span className="vk-text">{String.fromCharCode(...bufferRef.current)}</span>
          ) : (
            Array.from({ length: Math.min(length, 32) }).map((_, i) => (
              <span key={i} className="vk-dot" />
            ))
          )}
          {length > 32 && !showPassword && <span className="vk-overflow">+{length - 32}</span>}
          <span className="vk-cursor" />
        </div>
        {length > 0 && (
          <button
            type="button"
            className="vk-eye-btn"
            onClick={() => setShowPassword(!showPassword)}
            title="Toggle visibility"
          >
            {showPassword ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          </button>
        )}
      </div>

      {extraBelowDisplay}

      {/* Layer tabs and Security hint */}
      <div className="vk-controls-row">
        <div className="vk-security-hint">
          <SafetyOutlined /> 安全键盘保护中
        </div>
        <div className="vk-layer-tabs">
          <button
            className={`vk-tab ${activeLayer === 'alpha' ? 'active' : ''}`}
            onClick={() => setActiveLayer('alpha')}
          >
            abc
          </button>
          <button
            className={`vk-tab ${activeLayer === 'digits' ? 'active' : ''}`}
            onClick={() => setActiveLayer('digits')}
          >
            123
          </button>
          <button
            className={`vk-tab ${activeLayer === 'symbols' ? 'active' : ''}`}
            onClick={() => setActiveLayer('symbols')}
          >
            #+=
          </button>
        </div>
      </div>

      {/* Keyboard Grid */}
      <div className="vk-keyboard-body">
        {activeLayer === 'alpha' && (
          <AlphaLayer
            keys={alphaKeys}
            shiftActive={shiftActive}
            onKeyPress={handleKeyPress}
            onShiftToggle={() => setShiftActive(!shiftActive)}
            onBackspace={handleBackspace}
          />
        )}
        {activeLayer === 'digits' && (
          <DigitsLayer
            keys={digitKeys}
            onKeyPress={handleKeyPress}
            onSwitchToSymbols={() => setActiveLayer('symbols')}
            onBackspace={handleBackspace}
          />
        )}
        {activeLayer === 'symbols' && (
          <SymbolsLayer
            keys={symbolKeys}
            onKeyPress={handleKeyPress}
            onSwitchToDigits={() => setActiveLayer('digits')}
            onBackspace={handleBackspace}
          />
        )}

        <VkBottomRow
          showSpace={activeLayer !== 'digits'}
          onShuffle={reshuffleAll}
          onResetLayout={resetToStandard}
          onSpace={() => handleKeyPress(' ')}
          onClear={handleClear}
          onSubmit={handleSubmit}
          submitDisabled={length === 0 || loading}
          loading={loading}
          submitLabel={submitLabel}
        />
      </div>

      {onCancel && (
        <button className="vk-cancel" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  )
}
