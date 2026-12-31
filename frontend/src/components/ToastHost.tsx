import { useUIStore } from '@/store/uiStore'

/** 底部轻提示胶囊 */
export default function ToastHost() {
  const toasts = useUIStore((s) => s.toasts)
  if (toasts.length === 0) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-7 z-[200] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-fadeIn pointer-events-auto rounded-full border border-shelf-fg/15 bg-shelf-deep/95 px-4 py-2 text-[13px] font-medium text-shelf-fg shadow-[0_10px_28px_-8px_rgba(0,0,0,0.35)] backdrop-blur-md"
        >
          {t.msg}
        </div>
      ))}
    </div>
  )
}
