import { LoadingOutlined } from '@ant-design/icons'
import { VkKey } from './VkKey'
import { ShuffleIcon, KeyboardIcon } from './VkIcons'

interface VkBottomRowProps {
  showSpace: boolean
  onShuffle: () => void
  onResetLayout: () => void
  onSpace?: () => void
  onClear: () => void
  onSubmit: () => void
  submitDisabled: boolean
  loading: boolean
  submitLabel: string
}

export function VkBottomRow({
  showSpace,
  onShuffle,
  onResetLayout,
  onSpace,
  onClear,
  onSubmit,
  submitDisabled,
  loading,
  submitLabel
}: VkBottomRowProps) {
  return (
    <div className="vk-row vk-row-bottom">
      <VkKey className="vk-key vk-key-subfunc" onPress={onShuffle}>
        <ShuffleIcon />
      </VkKey>
      <VkKey className="vk-key vk-key-subfunc" onPress={onResetLayout}>
        <KeyboardIcon />
      </VkKey>
      {showSpace && onSpace && (
        <VkKey className="vk-key vk-key-space" onPress={onSpace}>
          Space
        </VkKey>
      )}
      <VkKey className="vk-key vk-key-func" onPress={onClear}>
        Clear
      </VkKey>
      <button
        className="vk-submit"
        onPointerDown={(e) => {
          e.preventDefault()
          onSubmit()
        }}
        disabled={submitDisabled}
        tabIndex={-1}
      >
        {loading ? <LoadingOutlined /> : submitLabel}
      </button>
    </div>
  )
}
