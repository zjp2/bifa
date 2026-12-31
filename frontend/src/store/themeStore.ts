import { create } from 'zustand'
import {
  DEFAULT_THEME_ID,
  DEFAULT_THEME_MODE,
  buildThemeVars,
  isThemeId,
  isThemeMode,
  resolveTheme,
  type ThemeId,
  type ThemeMode,
  type ThemeSeries,
} from '@/theme/themes'

/** 主题偏好存于本地（与 meta 的 THEME_VALUE_KEY / THEME_MODE_KEY 一致，仅本设备生效） */
const THEME_STORAGE_KEY = 'inkwell_theme_v1'
const THEME_MODE_STORAGE_KEY = 'inkwell_theme_mode_v1'

function readStored<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    let parsed: unknown = raw
    try {
      parsed = JSON.parse(raw)
    } catch {
      /* 兼容直接写入的纯字符串 */
    }
    return isValid(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeStored(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* 隐私模式等场景下存储不可用，忽略 */
  }
}

/** 把主题变量写到 documentElement，并同步 data-theme / meta theme-color */
function applyTheme(themeId: ThemeId, mode: ThemeMode): ThemeSeries {
  const { preset, seed, series } = resolveTheme(themeId, mode)
  if (typeof document === 'undefined') return series

  const root = document.documentElement
  const vars = buildThemeVars(seed)
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value)
  }
  root.dataset.theme = preset.id
  root.dataset.themeSeries = series
  root.dataset.themeMode = mode

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', seed.bg.middle)

  return series
}

interface ThemeState {
  themeId: ThemeId
  mode: ThemeMode
  /** 当前实际生效的明暗系列（标准主题随 mode / 系统外观变化） */
  series: ThemeSeries
  setTheme: (themeId: ThemeId) => void
  setMode: (mode: ThemeMode) => void
  resetTheme: () => void
}

const initialThemeId = readStored(THEME_STORAGE_KEY, DEFAULT_THEME_ID, isThemeId)
const initialMode = readStored(THEME_MODE_STORAGE_KEY, DEFAULT_THEME_MODE, isThemeMode)

export const useThemeStore = create<ThemeState>((set, get) => ({
  themeId: initialThemeId,
  mode: initialMode,
  series: 'light',

  setTheme: (themeId) => {
    if (!isThemeId(themeId)) return
    const series = applyTheme(themeId, get().mode)
    writeStored(THEME_STORAGE_KEY, themeId)
    set({ themeId, series })
  },

  setMode: (mode) => {
    if (!isThemeMode(mode)) return
    const series = applyTheme(get().themeId, mode)
    writeStored(THEME_MODE_STORAGE_KEY, mode)
    set({ mode, series })
  },

  resetTheme: () => {
    const series = applyTheme(DEFAULT_THEME_ID, DEFAULT_THEME_MODE)
    writeStored(THEME_STORAGE_KEY, DEFAULT_THEME_ID)
    writeStored(THEME_MODE_STORAGE_KEY, DEFAULT_THEME_MODE)
    set({ themeId: DEFAULT_THEME_ID, mode: DEFAULT_THEME_MODE, series })
  },
}))

/** 启动时还原本地主题偏好，返回实际生效的明暗系列 */
export function initTheme(): ThemeSeries {
  const { themeId, mode } = useThemeStore.getState()
  const series = applyTheme(themeId, mode)
  useThemeStore.setState({ series })
  return series
}

// 模块加载即写入一次主题变量，避免首屏闪烁
if (typeof window !== 'undefined') {
  initTheme()

  // 「标准」主题 + 跟随系统时，响应系统明暗变化
  if (typeof window.matchMedia === 'function') {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      const { themeId, mode } = useThemeStore.getState()
      if (themeId === 'light' && mode === 'auto') {
        const series = applyTheme(themeId, mode)
        useThemeStore.setState({ series })
      }
    }
    media.addEventListener?.('change', onChange)
  }
}
