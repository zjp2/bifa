import { useEffect, useState } from 'react'
import Modal from './Modal'
import { THEME_PRESETS, type ThemeMode } from '@/theme/themes'
import { useThemeStore } from '@/store/themeStore'

const MODE_OPTIONS: { value: ThemeMode; emoji: string; label: string; desc: string }[] = [
  { value: 'light', emoji: '☀️', label: '浅色', desc: '清晰明朗，适合日间' },
  { value: 'dark', emoji: '🌙', label: '深色', desc: '沉浸护眼，适合暗光' },
  { value: 'auto', emoji: '💻', label: '跟随系统', desc: '自动同步系统外观' },
]

const DESKTOP_QUERY = '(min-width: 768px)'

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(DESKTOP_QUERY).matches,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(DESKTOP_QUERY)
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

interface Props {
  open: boolean
  onClose: () => void
}

/** 主题外观设置：PC 端右侧抽屉 / 移动端弹层 */
export default function ThemeModal({ open, onClose }: Props) {
  const themeId = useThemeStore((s) => s.themeId)
  const mode = useThemeStore((s) => s.mode)
  const setTheme = useThemeStore((s) => s.setTheme)
  const setMode = useThemeStore((s) => s.setMode)
  const resetTheme = useThemeStore((s) => s.resetTheme)
  const isDesktop = useIsDesktop()

  const pickMode = (next: ThemeMode) => {
    if (themeId !== 'light') setTheme('light')
    setMode(next)
  }

  useEffect(() => {
    if (!open || !isDesktop) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, isDesktop, onClose])

  if (!open) return null

  const panel = (
    <>
      <div className="mb-2.5 flex items-center justify-between">
        <span className="modal-label !mb-0">视觉风格预设</span>
        <span className="text-[11px] text-ink-faded">{THEME_PRESETS.length} 套主题</span>
      </div>
      <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
        {THEME_PRESETS.map((preset) => {
          const active = themeId === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setTheme(preset.id)}
              title={preset.desc}
              className={`relative flex items-start gap-2.5 rounded-[10px] border p-2.5 pr-11 text-left transition-all duration-150 ${
                active
                  ? 'border-accent bg-accent/[0.07] shadow-[0_2px_10px_rgb(var(--accent-rgb)/0.14)]'
                  : 'border-margin-line/80 bg-paper/45 hover:border-ink-faded/60 hover:bg-paper/80'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] font-cn text-[13px] font-semibold text-white shadow-sm"
                style={{ background: preset.gradient, textShadow: '0 1px 2px rgba(0,0,0,0.28)' }}
              >
                {preset.label[0]}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium leading-snug text-ink">
                  {preset.label}
                </span>
                <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-ink-faded">
                  {preset.desc}
                </span>
              </span>
              {active && (
                <span className="absolute right-2.5 top-2.5 rounded-full bg-accent/15 px-1.5 py-px text-[10px] font-medium text-accent">
                  当前
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mb-2.5 mt-5 flex items-center justify-between">
        <span className="modal-label !mb-0">明暗外观模式</span>
        <span className="text-[11px] text-ink-faded">仅「标准」主题随此切换</span>
      </div>
      <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-1">
        {MODE_OPTIONS.map((opt) => {
          const active = themeId === 'light' && mode === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => pickMode(opt.value)}
              className={`flex items-center gap-2 rounded-[10px] border p-2.5 text-left transition-all duration-150 ${
                active
                  ? 'border-accent bg-accent/[0.07]'
                  : 'border-margin-line/80 bg-paper/45 hover:border-ink-faded/60 hover:bg-paper/80'
              }`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-paper-deep text-[14px]">
                {opt.emoji}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-medium text-ink">{opt.label}</span>
                <span className="mt-0.5 block truncate text-[10px] text-ink-faded">{opt.desc}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-margin-line/70 pt-3.5">
        <span className="text-[11px] text-ink-faded">主题偏好仅保存在本机浏览器</span>
        <button
          type="button"
          onClick={resetTheme}
          className="text-[12px] font-medium text-ink-soft transition-colors hover:text-accent"
        >
          恢复默认（暖纸）
        </button>
      </div>
    </>
  )

  if (!isDesktop) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="主题外观"
        subtitle="切换纸色与明暗风格"
        widthClass="max-w-[540px]"
      >
        {panel}
      </Modal>
    )
  }

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="主题外观">
      <div
        className="animate-backdropIn absolute inset-0 bg-black/45 backdrop-blur-[4px]"
        onClick={onClose}
      />
      <aside className="animate-drawerIn absolute bottom-0 right-0 top-0 flex w-[500px] max-w-[92vw] flex-col border-l border-margin-line bg-surface shadow-[-20px_0_50px_rgba(0,0,0,0.22)]">
        <header className="relative flex shrink-0 items-center justify-between border-b border-margin-line/70 px-6 py-5">
          <div>
            <h3 className="font-cn text-[18px] font-semibold text-ink">主题外观</h3>
            <p className="mt-0.5 text-[12px] text-ink-faded">选择适合此刻阅读与写作的配色</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            title="关闭"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[18px] leading-none text-ink-faded transition-colors hover:bg-paper-deep hover:text-ink"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{panel}</div>
      </aside>
    </div>
  )
}
