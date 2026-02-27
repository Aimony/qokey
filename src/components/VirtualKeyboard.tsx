import { useRef, useState, useCallback, useEffect } from 'react'
import { LoadingOutlined } from '@ant-design/icons'
import './VirtualKeyboard.css'

interface VirtualKeyboardProps {
  onSubmit: (passwordBytes: Uint8Array) => void
  onCancel?: () => void
  submitLabel?: string
  loading?: boolean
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

const ShuffleIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="16 3 21 3 21 8"></polyline>
    <line x1="4" y1="20" x2="21" y2="3"></line>
    <polyline points="21 16 21 21 16 21"></polyline>
    <line x1="15" y1="15" x2="21" y2="21"></line>
    <line x1="4" y1="4" x2="9" y2="9"></line>
  </svg>
)

const KeyboardIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
    <line x1="6" y1="8" x2="6.01" y2="8"></line>
    <line x1="10" y1="8" x2="10.01" y2="8"></line>
    <line x1="14" y1="8" x2="14.01" y2="8"></line>
    <line x1="18" y1="8" x2="18.01" y2="8"></line>
    <line x1="6" y1="12" x2="6.01" y2="12"></line>
    <line x1="10" y1="12" x2="10.01" y2="12"></line>
    <line x1="14" y1="12" x2="14.01" y2="12"></line>
    <line x1="18" y1="12" x2="18.01" y2="12"></line>
    <line x1="8" y1="16" x2="16" y2="16"></line>
  </svg>
)

const ShiftIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3v18" />
    <path d="m5 10 7-7 7 7" />
  </svg>
)

const BackspaceIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"></path>
    <line x1="18" y1="9" x2="12" y2="15"></line>
    <line x1="12" y1="9" x2="18" y2="15"></line>
  </svg>
)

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
  loading = false
}: VirtualKeyboardProps) {
  const bufferRef = useRef<number[]>([])
  const [length, setLength] = useState(0)
  const [alphaKeys, setAlphaKeys] = useState<string[]>(ALPHA_KEYS_QWERTY)
  const [digitKeys, setDigitKeys] = useState<string[]>(DIGIT_KEYS_PAD)
  const [symbolKeys, setSymbolKeys] = useState<string[]>(SYMBOL_KEYS_STD)
  const [shiftActive, setShiftActive] = useState(false)
  const [activeLayer, setActiveLayer] = useState<'alpha' | 'digits' | 'symbols'>('alpha')

  // Shuffle is optional, reset to QWERTY if not shuffled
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

  // Start with standard layout
  useEffect(() => {
    resetToStandard()
  }, [resetToStandard])

  const handleKeyPress = (char: string) => {
    const c = shiftActive ? char.toUpperCase() : char
    bufferRef.current.push(c.charCodeAt(0))
    setLength(bufferRef.current.length)
  }

  const handleBackspace = () => {
    if (bufferRef.current.length > 0) {
      bufferRef.current.pop()
      setLength(bufferRef.current.length)
    }
  }

  const handleClear = () => {
    // Overwrite buffer contents
    for (let i = 0; i < bufferRef.current.length; i++) {
      bufferRef.current[i] = 0
    }
    bufferRef.current.length = 0
    setLength(0)
  }

  const handleSubmit = () => {
    if (bufferRef.current.length === 0) return
    const arr = new Uint8Array(bufferRef.current)
    // Zeroize the local buffer immediately
    for (let i = 0; i < bufferRef.current.length; i++) {
      bufferRef.current[i] = 0
    }
    bufferRef.current.length = 0
    setLength(0)
    onSubmit(arr)
    // Reshuffle after submission
    reshuffleAll()
  }

  return (
    <div className="vk-container">
      {/* Password length indicator */}
      <div className="vk-display">
        <div className="vk-dots">
          {Array.from({ length: Math.min(length, 32) }).map((_, i) => (
            <span key={i} className="vk-dot" />
          ))}
          {length > 32 && <span className="vk-overflow">+{length - 32}</span>}
        </div>
        {length === 0 && <span className="vk-placeholder">Tap keys to enter password</span>}
      </div>

      {/* Layer tabs */}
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

      {/* Keyboard Grid - Mobile Style */}
      <div className="vk-keyboard-body">
        {activeLayer === 'alpha' && (
          <div className="vk-layer-alpha">
            <div className="vk-row">
              {alphaKeys.slice(0, 10).map((char, idx) => (
                <button
                  key={`alpha-0-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {shiftActive ? char.toUpperCase() : char}
                </button>
              ))}
            </div>
            <div className="vk-row">
              <div style={{ flex: 0.5 }}></div>
              {alphaKeys.slice(10, 19).map((char, idx) => (
                <button
                  key={`alpha-1-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {shiftActive ? char.toUpperCase() : char}
                </button>
              ))}
              <div style={{ flex: 0.5 }}></div>
            </div>
            <div className="vk-row">
              <button
                className={`vk-key vk-key-func ${shiftActive ? 'active' : ''}`}
                onPointerDown={(e) => {
                  e.preventDefault()
                  setShiftActive(!shiftActive)
                }}
                tabIndex={-1}
              >
                <ShiftIcon />
              </button>
              {alphaKeys.slice(19, 26).map((char, idx) => (
                <button
                  key={`alpha-2-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {shiftActive ? char.toUpperCase() : char}
                </button>
              ))}
              <button
                className="vk-key vk-key-func"
                onPointerDown={(e) => {
                  e.preventDefault()
                  handleBackspace()
                }}
                tabIndex={-1}
              >
                <BackspaceIcon />
              </button>
            </div>
          </div>
        )}

        {activeLayer === 'digits' && (
          <div className="vk-layer-digits">
            <div className="vk-row">
              {digitKeys.slice(0, 3).map((char, idx) => (
                <button
                  key={`digit-0-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
            </div>
            <div className="vk-row">
              {digitKeys.slice(3, 6).map((char, idx) => (
                <button
                  key={`digit-1-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
            </div>
            <div className="vk-row">
              {digitKeys.slice(6, 9).map((char, idx) => (
                <button
                  key={`digit-2-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
            </div>
            <div className="vk-row">
              <button
                className="vk-key vk-key-func"
                onPointerDown={(e) => {
                  e.preventDefault()
                  setActiveLayer('symbols')
                }}
                tabIndex={-1}
              >
                #+=
              </button>
              {digitKeys.slice(9, 10).map((char, idx) => (
                <button
                  key={`digit-3-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
              <button
                className="vk-key vk-key-func"
                onPointerDown={(e) => {
                  e.preventDefault()
                  handleBackspace()
                }}
                tabIndex={-1}
              >
                <BackspaceIcon />
              </button>
            </div>
          </div>
        )}

        {activeLayer === 'symbols' && (
          <div className="vk-layer-symbols">
            <div className="vk-row">
              {symbolKeys.slice(0, 10).map((char, idx) => (
                <button
                  key={`sym-0-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
            </div>
            <div className="vk-row">
              <div style={{ flex: 0.5 }}></div>
              {symbolKeys.slice(10, 19).map((char, idx) => (
                <button
                  key={`sym-1-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
              <div style={{ flex: 0.5 }}></div>
            </div>
            <div className="vk-row">
              <button
                className="vk-key vk-key-func"
                onPointerDown={(e) => {
                  e.preventDefault()
                  setActiveLayer('digits')
                }}
                tabIndex={-1}
              >
                123
              </button>
              {symbolKeys.slice(19, 26).map((char, idx) => (
                <button
                  key={`sym-2-${idx}`}
                  className="vk-key"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    handleKeyPress(char)
                  }}
                  tabIndex={-1}
                >
                  {char}
                </button>
              ))}
              <button
                className="vk-key vk-key-func"
                onPointerDown={(e) => {
                  e.preventDefault()
                  handleBackspace()
                }}
                tabIndex={-1}
              >
                <BackspaceIcon />
              </button>
            </div>
          </div>
        )}

        {/* Action / Bottom Row for all layers (except digits which has its own struct) */}
        {activeLayer !== 'digits' && (
          <div className="vk-row vk-row-bottom">
            <button
              className="vk-key vk-key-subfunc"
              onPointerDown={(e) => {
                e.preventDefault()
                reshuffleAll()
              }}
              tabIndex={-1}
            >
              <ShuffleIcon />
            </button>
            <button
              className="vk-key vk-key-subfunc"
              onPointerDown={(e) => {
                e.preventDefault()
                resetToStandard()
              }}
              tabIndex={-1}
            >
              <KeyboardIcon />
            </button>
            <button
              className="vk-key vk-key-space"
              onPointerDown={(e) => {
                e.preventDefault()
                handleKeyPress(' ')
              }}
              tabIndex={-1}
            >
              Space
            </button>
            <button
              className="vk-key vk-key-func"
              onPointerDown={(e) => {
                e.preventDefault()
                handleClear()
              }}
              tabIndex={-1}
            >
              Clear
            </button>
            <button
              className="vk-submit"
              onPointerDown={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
              disabled={length === 0 || loading}
              tabIndex={-1}
            >
              {loading ? <LoadingOutlined /> : submitLabel}
            </button>
          </div>
        )}
        {activeLayer === 'digits' && (
          <div className="vk-row vk-row-bottom">
            <button
              className="vk-key vk-key-subfunc"
              onPointerDown={(e) => {
                e.preventDefault()
                reshuffleAll()
              }}
              tabIndex={-1}
            >
              <ShuffleIcon />
            </button>
            <button
              className="vk-key vk-key-subfunc"
              onPointerDown={(e) => {
                e.preventDefault()
                resetToStandard()
              }}
              tabIndex={-1}
            >
              <KeyboardIcon />
            </button>
            <button
              className="vk-key vk-key-func"
              onPointerDown={(e) => {
                e.preventDefault()
                handleClear()
              }}
              tabIndex={-1}
            >
              Clear
            </button>
            <button
              className="vk-submit"
              onPointerDown={(e) => {
                e.preventDefault()
                handleSubmit()
              }}
              disabled={length === 0 || loading}
              tabIndex={-1}
            >
              {loading ? <LoadingOutlined /> : submitLabel}
            </button>
          </div>
        )}
      </div>

      {onCancel && (
        <button className="vk-cancel" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  )
}
