import { useEffect, useState } from 'react'
import Modal from './Modal'
import { THEME_PRESETS, type ThemeMode } from '@/theme/themes'
import { useThemeStore } from '@/store/themeStore'

const MODE_OPTIONS: { value: ThemeMode; emoji: string; label: string; desc: string }[] = [
  { value: 'light', emoji: '☀️', label: '优雅浅色', desc: '清晰明朗，适合日间' },
  { value: 'dark', emoji: '🌙', label: '极客深色', desc: '沉浸护眼，适合暗光' },
  { value: 'auto', emoji: '💻', label: '跟随系统', desc: '自动同步系统外观' },
]

const DESKTOP_QUERY = '(min-width: 768px)'

/** 桌面端（≥768px）用右侧抽屉，窄屏用居中弹层 */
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

/** 主题色设置：PC 端右侧抽屉 / 移动端弹层，参考 meta 主题设置提供 13 套视觉预设 + 亮暗模式 */
export default function ThemeModal({ open, onClose }: Props) {
  const themeId = useThemeStore((s) => s.themeId)
  const mode = useThemeStore((s) => s.mode)
  const setTheme = useThemeStore((s) => s.setTheme)
  const setMode = useThemeStore((s) => s.setMode)
  const resetTheme = useThemeStore((s) => s.resetTheme)
  const isDesktop = useIsDesktop()

  // 亮暗模式只作用于「标准」主题；点击时顺带切到「标准」让效果立即可见
  const pickMode = (next: ThemeMode) => {
    if (themeId !== 'light') setTheme('light')
    setMode(next)
  }

  // 抽屉模式下的 Esc 关闭（Modal 自己处理 Esc）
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
      {/* 视觉风格预设 */}
      <div className="mb-2 flex items-center justify-between">
        <span className="modal-label !mb-0">
          <span className="mr-1.5 text-gold">§</span>视觉风格预设
        </span>
        <span className="font-latin text-[10px] italic tracking-wide text-ink-faded">
          参考 meta · {THEME_PRESETS.length} 套主题
        </span>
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
              className={`relative flex items-start gap-2.5 rounded-book border p-2.5 pr-12 text-left transition-all duration-200 ${
                active
                  ? 'border-accent bg-accent/[0.07] shadow-[0_4px_14px_rgb(var(--accent-rgb)/0.16)]'
                  : 'border-margin-line bg-surface/60 hover:-translate-y-px hover:border-accent/50 hover:bg-gold/[0.05]'
              }`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] font-cn text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_1px_3px_rgba(0,0,0,0.25)]"
                style={{ background: preset.gradient, textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}
              >
                {preset.label[0]}
              </span>
              <span className="min-w-0">
                <span className="block font-cn text-[13px] font-semibold leading-snug text-ink">
                  {preset.label}
                </span>
                <span className="mt-0.5 block font-cn text-[11px] leading-snug text-ink-faded">
                  {preset.desc}
                </span>
              </span>
              {active && (
                <span className="absolute right-2.5 top-2.5 rounded-full bg-accent/15 px-1.5 py-px font-cn text-[10px] leading-normal text-accent">
                  已激活
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* 色彩外观模式 */}
      <div className="mb-2 mt-5 flex items-center justify-between">
        <span className="modal-label !mb-0">
          <span className="mr-1.5 text-gold">§</span>色彩外观模式
        </span>
        <span className="font-latin text-[10px] italic tracking-wide text-ink-faded">
          仅「标准」主题随此切换明暗
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-1">
        {MODE_OPTIONS.map((opt) => {
          const active = themeId === 'light' && mode === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => pickMode(opt.value)}
              className={`flex items-center gap-2.5 rounded-book border p-2.5 text-left transition-all duration-200 ${
                active
                  ? 'border-accent bg-accent/[0.07]'
                  : 'border-margin-line bg-surface/60 hover:border-accent/50 hover:bg-gold/[0.05]'
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-margin-line bg-paper-deep text-[16px]">
                {opt.emoji}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-cn text-[12px] font-medium text-ink">
                  {opt.label}
                </span>
                <span className="mt-0.5 block truncate font-cn text-[10px] text-ink-faded">
                  {opt.desc}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* 底部说明 */}
      <div className="mt-5 flex items-center justify-between border-t border-dashed border-margin-line pt-3">
        <span className="font-latin text-[11px] italic text-ink-faded">
          主题偏好仅保存在本机浏览器
        </span>
        <button
          type="button"
          onClick={resetTheme}
          className="font-cn text-[12px] text-ink-faded underline-offset-2 transition-colors hover:text-accent hover:underline"
        >
          恢复默认 · 暖纸
        </button>
      </div>
    </>
  )

  // 移动端：居中弹层
  if (!isDesktop) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="主题色"
        subtitle="— Theme Presets —"
        widthClass="max-w-[560px]"
      >
        {panel}
      </Modal>
    )
  }

  // PC 端：右侧抽屉
  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="主题色">
      <div
        className="animate-backdropIn absolute inset-0 bg-black/55 backdrop-blur-[4px]"
        onClick={onClose}
      />
      <aside className="animate-drawerIn absolute right-0 top-0 bottom-0 flex w-[520px] max-w-[92vw] flex-col border-l border-paper-shadow bg-surface shadow-[-24px_0_60px_rgba(0,0,0,0.35)]">
        {/* 内描边装饰 */}
        <div className="pointer-events-none absolute inset-[6px] rounded-[4px] border border-margin-line" />

        <header className="relative shrink-0 px-7 pb-4 pt-8 text-center">
          <h3 className="font-latin text-2xl font-semibold text-ink">主题色</h3>
          <p className="mt-1.5 font-latin text-xs italic tracking-wider text-ink-faded">
            — Theme Presets —
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            title="关闭"
            className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full border border-margin-line bg-surface/80 text-base leading-none text-ink-soft transition-colors hover:border-accent hover:text-accent"
          >
            ×
          </button>
        </header>

        <div className="relative min-h-0 flex-1 overflow-y-auto px-7 pb-6">{panel}</div>
      </aside>
    </div>
  )
}
