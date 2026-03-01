import { VkKey } from './VkKey'
import { BackspaceIcon } from './VkIcons'

interface DigitsLayerProps {
  keys: string[]
  onKeyPress: (char: string) => void
  onSwitchToSymbols: () => void
  onBackspace: () => void
}

export function DigitsLayer({
  keys,
  onKeyPress,
  onSwitchToSymbols,
  onBackspace
}: DigitsLayerProps) {
  return (
    <div className="vk-layer-digits">
      <div className="vk-row">
        {keys.slice(0, 3).map((char, idx) => (
          <VkKey key={`digit-0-${idx}`} onPress={() => onKeyPress(char)}>
            {char}
          </VkKey>
        ))}
      </div>
      <div className="vk-row">
        {keys.slice(3, 6).map((char, idx) => (
          <VkKey key={`digit-1-${idx}`} onPress={() => onKeyPress(char)}>
            {char}
          </VkKey>
        ))}
      </div>
      <div className="vk-row">
        {keys.slice(6, 9).map((char, idx) => (
          <VkKey key={`digit-2-${idx}`} onPress={() => onKeyPress(char)}>
            {char}
          </VkKey>
        ))}
      </div>
      <div className="vk-row">
        <VkKey className="vk-key vk-key-func" onPress={onSwitchToSymbols}>
          #+=
        </VkKey>
        {keys.slice(9, 10).map((char, idx) => (
          <VkKey key={`digit-3-${idx}`} onPress={() => onKeyPress(char)}>
            {char}
          </VkKey>
        ))}
        <VkKey className="vk-key vk-key-func" onPress={onBackspace}>
          <BackspaceIcon />
        </VkKey>
      </div>
    </div>
  )
}
