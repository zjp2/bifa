import type { Journal } from '@/types'

interface Props {
  journal: Journal
  className?: string
  style?: React.CSSProperties
}

/** 现代精装书封面：细腻书脊压痕 + 克制排印 + 干净底栏 */
export default function BookCover({ journal: b, className = '', style }: Props) {
  const entryCount = b.chapters.reduce((s, c) => s + c.entries.length, 0)
  const desc = b.desc || b.description || ''

  return (
    <div
      className={`relative flex h-full flex-col overflow-hidden rounded-l-[3px] rounded-r-[10px] p-3.5 pl-5 text-white sm:p-4 sm:pl-6 md:p-5 md:pl-7 ${className}`}
      style={{
        backgroundColor: b.color,
        backgroundImage:
          'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 42%, rgba(0,0,0,0.18) 100%)',
        boxShadow:
          'inset 1px 0 0 rgba(255,255,255,0.16), inset -1px 0 2px rgba(0,0,0,0.28), 0 10px 24px -10px rgba(0,0,0,0.38), 0 2px 6px rgba(0,0,0,0.14)',
        ...style,
      }}
    >
      {/* 书脊压痕 */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-3 sm:w-3.5"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.26) 0%, rgba(255,255,255,0.12) 68%, rgba(0,0,0,0.22) 86%, transparent 100%)',
        }}
      />

      {/* 顶部微光细饰条 */}
      <div className="mb-2.5 flex items-center justify-between text-[10px] tracking-[0.18em] text-white/55">
        <span className="font-mono uppercase">VOL</span>
        <span className="h-px flex-1 mx-2 bg-white/15" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
      </div>

      {/* 书名 */}
      <h3 className="line-clamp-2 font-cn text-[18px] font-semibold leading-snug tracking-wide text-white sm:text-[20px] md:text-[22px]">
        {b.name}
      </h3>

      {/* 封面图（可选） */}
      {b.coverImage && (
        <div
          className="mt-2.5 w-full overflow-hidden rounded-[6px] ring-1 ring-white/20 shadow-[0_4px_12px_rgba(0,0,0,0.25)] sm:mt-3"
          style={{ aspectRatio: '4 / 3' }}
        >
          <img src={b.coverImage} alt={b.name} className="h-full w-full object-cover" />
        </div>
      )}

      {/* 题记 */}
      {desc && (
        <p
          className={`line-clamp-2 font-sans text-[11px] leading-relaxed text-white/70 sm:text-[12px] ${
            b.coverImage ? 'mt-2' : 'mt-2.5'
          }`}
        >
          {desc}
        </p>
      )}

      {/* 底部元信息 */}
      <div className="mt-auto flex items-center justify-between border-t border-white/15 pt-2 font-sans text-[11px] tabular-nums text-white/70">
        <span>{b.chapters.length} 章</span>
        <span>{entryCount} 则</span>
      </div>
    </div>
  )
}
