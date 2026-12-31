import { useEffect, type ReactNode } from 'react'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  children: ReactNode
  /** 自定义容器宽度类 */
  widthClass?: string
}

/** 现代书房模态弹层：单层发丝边框 + 柔和聚焦遮罩 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  widthClass = 'max-w-[440px]',
}: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="animate-backdropIn fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[4px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={`modal-card ${widthClass}`}>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          title="关闭"
          className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-[7px] text-[16px] leading-none text-ink-faded transition-colors hover:bg-paper-deep hover:text-ink"
        >
          ×
        </button>
        {title && (
          <div className="mb-5 pr-7">
            <h3 className="font-cn text-[18px] font-semibold text-ink">{title}</h3>
            {subtitle && <p className="mt-1 text-[12px] text-ink-faded">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
