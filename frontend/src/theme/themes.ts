/**
 * 主题色预设
 *
 * 直接取自 meta（@veltra/styles）的 13 套视觉主题预设（color.primary / bg / border / text-color），
 * 再映射为墨笺的纸张、墨色、朱砂、鎏金、木架等语义 CSS 变量。
 * 预设顺序、名称、描述与渐变色均与 meta 主题设置一一对应。
 */

export const THEME_IDS = [
  'light',
  'warm-paper',
  'milky-soft',
  'dopamine-pop',
  'ink-wash',
  'frosted-acrylic',
  'editorial-broadsheet',
  'dark',
  'cinema-scope',
  'tech-toy',
  'future-sci-fi',
  'midnight-vinyl',
  'noir-atelier',
] as const
export type ThemeId = (typeof THEME_IDS)[number]

export const THEME_MODES = ['light', 'dark', 'auto'] as const
export type ThemeMode = (typeof THEME_MODES)[number]

export type ThemeSeries = 'light' | 'dark'

/** meta 主题 token 中与墨笺配色相关的部分 */
export interface ThemeSeed {
  series: ThemeSeries
  primary: string
  success: string
  warning: string
  danger: string
  info: string
  onPrimary?: string
  bg: {
    top: string
    middle: string
    bottom: string
    hover: string
    black: string
  }
  text: {
    title: string
    main: string
    second: string
    placeholder: string
    white: string
  }
  border: string
}

export interface ThemePreset {
  id: ThemeId
  label: string
  desc: string
  /** 预设卡片图标底色（与 meta 设置面板一致） */
  gradient: string
  /** 'light'（标准）跟随亮暗模式切换，不固定 seed */
  seed?: ThemeSeed
}

/** meta lightTheme */
const LIGHT_SEED: ThemeSeed = {
  series: 'light',
  primary: '#2563eb',
  success: '#16a34a',
  warning: '#d97706',
  danger: '#dc2626',
  info: '#0891b2',
  bg: { top: '#ffffff', middle: '#fafafa', bottom: '#f4f4f5', hover: '#f4f4f5', black: '#000000' },
  text: { title: '#18181b', main: '#3f3f46', second: '#71717a', placeholder: '#a1a1aa', white: '#ffffff' },
  border: '#e4e4e7',
}

/** meta darkTheme */
const DARK_SEED: ThemeSeed = {
  series: 'dark',
  primary: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#06b6d4',
  bg: { top: '#1c1c21', middle: '#141417', bottom: '#0c0c0e', hover: '#26262c', black: '#000000' },
  text: { title: '#f4f4f5', main: '#d4d4d8', second: '#a1a1aa', placeholder: '#71717a', white: '#ffffff' },
  border: '#37373f',
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'light',
    label: '标准',
    desc: '默认浅色基座。亮暗模式在标准浅色与标准深色之间切换。',
    gradient: 'linear-gradient(135deg, #1890ff, #096dd9)',
  },
  {
    id: 'warm-paper',
    label: '暖纸',
    desc: '暖棉纸底与焦柿红，衬线标题的冬日午后斜光。',
    gradient: 'linear-gradient(135deg, #B84A27, #F3EDE3)',
    seed: {
      series: 'light',
      primary: '#B84A27',
      success: '#4F6E48',
      warning: '#8F5A14',
      danger: '#AC3E34',
      info: '#4F6B78',
      onPrimary: '#FFFDF9',
      bg: { top: '#FFFDF9', middle: '#F3EDE3', bottom: '#FAF7F2', hover: '#E9E0D1', black: '#2C231D' },
      text: { title: '#2C231D', main: '#2C231D', second: '#66584D', placeholder: '#948477', white: '#FFFDF9' },
      border: '#E2D7C5',
    },
  },
  {
    id: 'milky-soft',
    label: '奶油',
    desc: '奶油燕麦白与覆盆子红，柔雾陶瓷浮雕的甜点工作室晨光。',
    gradient: 'linear-gradient(135deg, #B33951, #F4EAE5)',
    seed: {
      series: 'light',
      primary: '#B33951',
      success: '#4D7A5E',
      warning: '#94621A',
      danger: '#BD3A3A',
      info: '#4C7E8C',
      onPrimary: '#FFFDFB',
      bg: { top: '#FFFDFB', middle: '#F4EAE5', bottom: '#FBF6F3', hover: '#EBDCD4', black: '#3A2522' },
      text: { title: '#3A2522', main: '#3A2522', second: '#725550', placeholder: '#A48781', white: '#FFFDFB' },
      border: '#E5D1C8',
    },
  },
  {
    id: 'dopamine-pop',
    label: '多巴胺',
    desc: '画廊奶白底与电光撞色，锐利墨线配实体偏移硬影。',
    gradient: 'linear-gradient(135deg, #D6155F, #1E4BFF)',
    seed: {
      series: 'light',
      primary: '#D6155F',
      success: '#1D8A4E',
      warning: '#C2450C',
      danger: '#C92E1C',
      info: '#1E4BFF',
      onPrimary: '#FFFFFF',
      bg: { top: '#FFFFFF', middle: '#F2EFE6', bottom: '#FAF9F4', hover: '#E6E1D3', black: '#18141E' },
      text: { title: '#18141E', main: '#18141E', second: '#544D60', placeholder: '#847D92', white: '#FFFFFF' },
      border: '#18141E',
    },
  },
  {
    id: 'ink-wash',
    label: '水墨',
    desc: '玉版生宣留白与松烟浓墨，朱砂点缀的新中式水墨。',
    gradient: 'linear-gradient(135deg, #1F2B30, #962E22)',
    seed: {
      series: 'light',
      primary: '#1F2B30',
      success: '#2E5B4C',
      warning: '#8A663E',
      danger: '#962E22',
      info: '#356B7A',
      onPrimary: '#FAFBF9',
      bg: { top: '#FAFBF9', middle: '#E9ECE9', bottom: '#F4F6F4', hover: '#DBE0DC', black: '#15191B' },
      text: { title: '#15191B', main: '#15191B', second: '#4B555B', placeholder: '#7D878C', white: '#FAFBF9' },
      border: '#C4CBC6',
    },
  },
  {
    id: 'frosted-acrylic',
    label: '亚克力',
    desc: '冷雾蓝底与光学钴蓝，半透明白玻璃的层叠高光切边。',
    gradient: 'linear-gradient(135deg, #1B5CE6, #E8EEF5)',
    seed: {
      series: 'light',
      primary: '#1B5CE6',
      success: '#187953',
      warning: '#96551F',
      danger: '#C93445',
      info: '#4C7E9E',
      onPrimary: '#FFFFFF',
      bg: { top: '#FFFFFF', middle: '#F3F6FA', bottom: '#E8EEF5', hover: '#DCE5F0', black: '#16212B' },
      text: { title: '#16212B', main: '#16212B', second: '#4C5D6E', placeholder: '#7B8C9E', white: '#FFFFFF' },
      border: '#D8E0E9',
    },
  },
  {
    id: 'editorial-broadsheet',
    label: '社论',
    desc: '微黄新闻纸与纯黑油墨，零圆角的高对比衬线排印。',
    gradient: 'linear-gradient(135deg, #111110, #A3241B)',
    seed: {
      series: 'light',
      primary: '#111110',
      success: '#2F6B3C',
      warning: '#8A5A10',
      danger: '#A3241B',
      info: '#34567A',
      onPrimary: '#F6F2E8',
      bg: { top: '#F8F4EA', middle: '#E9E3D4', bottom: '#F2EDE1', hover: '#DCD4C1', black: '#111110' },
      text: { title: '#111110', main: '#111110', second: '#4B4740', placeholder: '#7A7468', white: '#F6F2E8' },
      border: '#111110',
    },
  },
  {
    id: 'dark',
    label: '深色',
    desc: '默认深色基座，不跟随亮暗模式。',
    gradient: 'linear-gradient(135deg, #1f1f1f, #141414)',
    seed: DARK_SEED,
  },
  {
    id: 'cinema-scope',
    label: '宽幕',
    desc: '放映厅深黑与钨丝炽橙，变形镜冰青点缀的宽银幕影院美学。',
    gradient: 'linear-gradient(135deg, #F26B3A, #090B0E)',
    seed: {
      series: 'dark',
      primary: '#F26B3A',
      success: '#4CC99E',
      warning: '#F26B3A',
      danger: '#E85D5D',
      info: '#7EE8EF',
      onPrimary: '#0E0705',
      bg: { top: '#11151B', middle: '#181E26', bottom: '#090B0E', hover: '#232B36', black: '#050608' },
      text: { title: '#F3EFE8', main: '#F3EFE8', second: '#A0AAB8', placeholder: '#687382', white: '#F3EFE8' },
      border: '#28323F',
    },
  },
  {
    id: 'tech-toy',
    label: '机玩',
    desc: '暗黑炭底与酸性信号绿，工业洗水标的深色潮牌机能风。',
    gradient: 'linear-gradient(135deg, #5CE635, #0A0C0B)',
    seed: {
      series: 'dark',
      primary: '#5CE635',
      success: '#47D674',
      warning: '#D8F53E',
      danger: '#F25757',
      info: '#4FB3D9',
      onPrimary: '#081405',
      bg: { top: '#131715', middle: '#1B211E', bottom: '#0A0C0B', hover: '#252E29', black: '#040605' },
      text: { title: '#EEF4EF', main: '#EEF4EF', second: '#9CA8A0', placeholder: '#647068', white: '#EEF4EF' },
      border: '#36423B',
    },
  },
  {
    id: 'future-sci-fi',
    label: '科幻',
    desc: '深渊青黑与全息青绿，蓝绿光学 HUD 的黑客终端感。',
    gradient: 'linear-gradient(135deg, #19E6CC, #030B0D)',
    seed: {
      series: 'dark',
      primary: '#19E6CC',
      success: '#2EE696',
      warning: '#F2C14E',
      danger: '#FF5C77',
      info: '#4A9EFF',
      onPrimary: '#021614',
      bg: { top: '#07161A', middle: '#0B2026', bottom: '#030B0D', hover: '#122E36', black: '#020708' },
      text: { title: '#E4FBF8', main: '#E4FBF8', second: '#82B8B8', placeholder: '#4A7A7E', white: '#E4FBF8' },
      border: '#1C4B56',
    },
  },
  {
    id: 'midnight-vinyl',
    label: '爵士',
    desc: '黑胶炭黑与胡桃木，暖钨丝琥珀色的打烊前唱片行。',
    gradient: 'linear-gradient(135deg, #E0A046, #17120F)',
    seed: {
      series: 'dark',
      primary: '#E0A046',
      success: '#8FBF8A',
      warning: '#E0A046',
      danger: '#E2705F',
      info: '#7FA6B8',
      onPrimary: '#1B130B',
      bg: { top: '#211A15', middle: '#2A211A', bottom: '#17120F', hover: '#33281F', black: '#0F0B09' },
      text: { title: '#F2E7D8', main: '#F2E7D8', second: '#B9A892', placeholder: '#94826D', white: '#F2E7D8' },
      border: '#46372A',
    },
  },
  {
    id: 'noir-atelier',
    label: '暗室',
    desc: '暖炭近黑与银灰细线，只靠字阶与留白分层的衬线极简。',
    gradient: 'linear-gradient(135deg, #D9D5CE, #0C0B0A)',
    seed: {
      series: 'dark',
      primary: '#D9D5CE',
      success: '#9DB8A0',
      warning: '#B9A98F',
      danger: '#D97C70',
      info: '#8FA6B8',
      onPrimary: '#0C0B0A',
      bg: { top: '#141312', middle: '#1B1A18', bottom: '#0C0B0A', hover: '#242220', black: '#070706' },
      text: { title: '#EDEAE5', main: '#EDEAE5', second: '#A29E98', placeholder: '#807C76', white: '#EDEAE5' },
      border: '#3D3B37',
    },
  },
]

/** 默认主题：暖纸（与墨笺原本的古籍手札配色最接近） */
export const DEFAULT_THEME_ID: ThemeId = 'warm-paper'
export const DEFAULT_THEME_MODE: ThemeMode = 'light'

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value)
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (THEME_MODES as readonly string[]).includes(value)
}

type RGB = [number, number, number]

function parseHex(value: string): RGB | null {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return null
  let hex = match[1]
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('')
  }
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]
}

function toHex(rgb: RGB): string {
  return (
    '#' +
    rgb
      .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'))
      .join('')
  )
}

/** 线性混色：weight 为 overlay 的占比 */
export function mixColor(base: string, overlay: string, weight: number): string {
  const a = parseHex(base)
  const b = parseHex(overlay)
  if (!a || !b) return overlay
  return toHex(a.map((v, i) => v * (1 - weight) + b[i] * weight) as RGB)
}

function channels(value: string): string | null {
  const rgb = parseHex(value)
  return rgb ? rgb.join(' ') : null
}

function luminance(hex: string): number {
  const rgb = parseHex(hex)
  if (!rgb) return 0
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** 主色上的前景色：meta 未声明 onPrimary 时按亮度推断 */
function contrastOn(hex: string): string {
  return luminance(hex) > 0.55 ? '#111111' : '#ffffff'
}

export function prefersDarkScheme(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
}

export interface ResolvedTheme {
  preset: ThemePreset
  seed: ThemeSeed
  series: ThemeSeries
}

/** 解析实际生效的预设：'light'（标准）随亮暗模式在标准浅色 / 标准深色间切换 */
export function resolveTheme(themeId: ThemeId, mode: ThemeMode): ResolvedTheme {
  const preset = THEME_PRESETS.find((p) => p.id === themeId) ?? THEME_PRESETS[0]
  if (preset.id === 'light' || !preset.seed) {
    const dark = mode === 'dark' || (mode === 'auto' && prefersDarkScheme())
    return { preset, seed: dark ? DARK_SEED : LIGHT_SEED, series: dark ? 'dark' : 'light' }
  }
  return { preset, seed: preset.seed, series: preset.seed.series }
}

/**
 * 把 meta 主题 seed 映射为墨笺的语义 CSS 变量（含 -rgb 通道，供 Tailwind 透明度修饰符使用）。
 */
export function buildThemeVars(seed: ThemeSeed): Record<string, string> {
  const light = seed.series === 'light'
  const shelf = mixColor(seed.bg.black, seed.text.white, light ? 0 : 0.06)
  const shelfDeep = mixColor(seed.bg.black, '#000000', light ? 0.45 : 0.35)
  const shelfFg = seed.text.white

  const palette: Record<string, string> = {
    '--paper': seed.bg.middle,
    '--paper-deep': light
      ? mixColor(seed.bg.middle, seed.bg.hover, 0.9)
      : mixColor(seed.bg.middle, '#000000', 0.35),
    '--paper-shadow': light ? mixColor(seed.bg.hover, seed.text.title, 0.12) : seed.bg.hover,
    '--surface': seed.bg.top,
    '--ink': seed.text.title,
    '--ink-soft': seed.text.second,
    '--ink-faded': seed.text.placeholder,
    '--accent': seed.primary,
    '--accent-soft': mixColor(seed.primary, '#ffffff', 0.28),
    '--on-accent': seed.onPrimary ?? contrastOn(seed.primary),
    '--gold': seed.warning,
    '--leaf': seed.success,
    '--margin-line': light ? mixColor(seed.border, seed.text.title, 0.12) : seed.border,
    '--shelf': shelf,
    '--shelf-deep': shelfDeep,
    '--shelf-light': mixColor(shelf, shelfFg, 0.26),
    '--shelf-fg': shelfFg,
    '--shelf-fg-dim': mixColor(shelfFg, shelf, 0.42),
    '--shelf-gold': mixColor(seed.warning, shelfFg, 0.45),
    '--shelf-accent': mixColor(seed.primary, shelfFg, 0.35),
  }

  const vars: Record<string, string> = {}
  for (const [name, value] of Object.entries(palette)) {
    vars[name] = value
    const rgb = channels(value)
    if (rgb) vars[`${name}-rgb`] = rgb
  }
  return vars
}
