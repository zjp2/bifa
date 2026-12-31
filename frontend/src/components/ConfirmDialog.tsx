import Modal from './Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} widthClass="max-w-[380px]">
      <p className="mb-6 text-[13.5px] leading-relaxed text-ink-soft">{message}</p>
      <div className="flex justify-end gap-2.5">
        <button type="button" onClick={onCancel} className="btn-ghost">
          {cancelText}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`inline-flex items-center justify-center rounded-[8px] px-4 py-2 text-[13px] font-medium transition-all ${
            danger
              ? 'bg-accent text-on-accent shadow-sm hover:opacity-90'
              : 'btn-ink'
          }`}
        >
          {confirmText}
        </button>
      </div>
    </Modal>
  )
}
