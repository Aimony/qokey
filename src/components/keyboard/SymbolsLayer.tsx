import { VkKey } from './VkKey'
import { BackspaceIcon } from './VkIcons'

interface SymbolsLayerProps {
  keys: string[]
  onKeyPress: (char: string) => void
  onSwitchToDigits: () => void
  onBackspace: () => void
}

export function SymbolsLayer({
  keys,
  onKeyPress,
  onSwitchToDigits,
  onBackspace
}: SymbolsLayerProps) {
  return (
    <div className="vk-layer-symbols">
      <div className="vk-row">
        {keys.slice(0, 10).map((char, idx) => (
          <VkKey key={`sym-0-${idx}`} onPress={() => onKeyPress(char)}>
            {char}
          </VkKey>
        ))}
      </div>
      <div className="vk-row">
        <div style={{ flex: 0.5 }}></div>
        {keys.slice(10, 19).map((char, idx) => (
          <VkKey key={`sym-1-${idx}`} onPress={() => onKeyPress(char)}>
            {char}
          </VkKey>
        ))}
        <div style={{ flex: 0.5 }}></div>
      </div>
      <div className="vk-row">
        <VkKey className="vk-key vk-key-func" onPress={onSwitchToDigits}>
          123
        </VkKey>
        {keys.slice(19, 26).map((char, idx) => (
          <VkKey key={`sym-2-${idx}`} onPress={() => onKeyPress(char)}>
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
