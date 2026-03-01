import { VkKey } from './VkKey'
import { ShiftIcon, BackspaceIcon } from './VkIcons'

interface AlphaLayerProps {
  keys: string[]
  shiftActive: boolean
  onKeyPress: (char: string) => void
  onShiftToggle: () => void
  onBackspace: () => void
}

export function AlphaLayer({
  keys,
  shiftActive,
  onKeyPress,
  onShiftToggle,
  onBackspace
}: AlphaLayerProps) {
  return (
    <div className="vk-layer-alpha">
      <div className="vk-row">
        {keys.slice(0, 10).map((char, idx) => (
          <VkKey key={`alpha-0-${idx}`} onPress={() => onKeyPress(char)}>
            {shiftActive ? char.toUpperCase() : char}
          </VkKey>
        ))}
      </div>
      <div className="vk-row">
        <div style={{ flex: 0.5 }}></div>
        {keys.slice(10, 19).map((char, idx) => (
          <VkKey key={`alpha-1-${idx}`} onPress={() => onKeyPress(char)}>
            {shiftActive ? char.toUpperCase() : char}
          </VkKey>
        ))}
        <div style={{ flex: 0.5 }}></div>
      </div>
      <div className="vk-row">
        <VkKey
          className={`vk-key vk-key-func ${shiftActive ? 'active' : ''}`}
          onPress={onShiftToggle}
        >
          <ShiftIcon />
        </VkKey>
        {keys.slice(19, 26).map((char, idx) => (
          <VkKey key={`alpha-2-${idx}`} onPress={() => onKeyPress(char)}>
            {shiftActive ? char.toUpperCase() : char}
          </VkKey>
        ))}
        <VkKey className="vk-key vk-key-func" onPress={onBackspace}>
          <BackspaceIcon />
        </VkKey>
      </div>
    </div>
  )
}
