import { ReactNode } from 'react'

interface VkKeyProps {
  children: ReactNode
  className?: string
  onPress: () => void
  disabled?: boolean
}

export function VkKey({ children, className = 'vk-key', onPress, disabled }: VkKeyProps) {
  return (
    <button
      className={className}
      onPointerDown={(e) => {
        e.preventDefault()
        onPress()
      }}
      tabIndex={-1}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
