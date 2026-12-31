import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useJournalStore } from '@/store/journalStore'
import { useUIStore } from '@/store/uiStore'
import Modal from '@/components/Modal'
import ProfileModal from '@/components/ProfileModal'
import BookCover from '@/components/BookCover'
import OpeningBookOverlay from '@/components/OpeningBookOverlay'
import InspirationModal from '@/components/InspirationModal'
import AskShelfModal from '@/components/AskShelfModal'
import ConfirmDialog from '@/components/ConfirmDialog'
import ThemeModal from '@/components/ThemeModal'
import BeianFooter from '@/components/BeianFooter'
import { BOOK_COLORS, type Journal } from '@/types'
import { initialsOf } from '@/utils'
import { getDailyQuote } from '@/data/quotes'

export default function BookshelfPage() {
  const navigate = useNavigate()
  const toast = useUIStore((s) => s.toast)
  const user = useAuthStore((s) => s.user)
  const journals = useJournalStore((s) => s.journals)
  const createJournal = useJournalStore((s) => s.createJournal)
  const deleteJournal = useJournalStore((s) => s.deleteJournal)

  const [modalOpen, setModalOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [inspirationOpen, setInspirationOpen] = useState(false)
  const [askOpen, setAskOpen] = useState(false)
  const [openingBook, setOpeningBook] = useState<{ journal: Journal; rect: DOMRect } | null>(null)
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [color, setColor] = useState(BOOK_COLORS[0].value)
  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Journal | null>(null)

  const dailyQuote = useMemo(() => getDailyQuote(), [])

  const stats = useMemo(() => {
    let totalEntries = 0
    let totalWords = 0
    const recentEntries: { title: string; date: number; journalId: string; entryId: string }[] = []

    for (const j of journals) {
      for (const c of j.chapters) {
        for (const e of c.entries) {
          totalEntries++
          const text = e.content.replace(/<[^>]*>/g, '')
          totalWords += text.length
          recentEntries.push({
            title: e.title || '无题',
            date: typeof e.date === 'number' ? e.date : new Date(e.date).getTime(),
            journalId: j.id,
            entryId: e.id,
          })
        }
      }
    }

    recentEntries.sort((a, b) => b.date - a.date)
    const recent = recentEntries.slice(0, 3)
    const streakDays = calculateStreak(recentEntries.map((e) => e.date))

    return { totalEntries, totalWords, recent, streakDays }
  }, [journals])

  const openModal = () => {
    setName('')
    setDesc('')
    setColor(BOOK_COLORS[0].value)
    setCoverImage(null)
    setModalOpen(true)
  }

  const onPickCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast('图片不宜超过 5MB')
      return
    }
    const img = new Image()
    img.onload = () => {
      const MAX = 800
      let { width, height } = img
      if (width > MAX || height > MAX) {
        const ratio = Math.min(MAX / width, MAX / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, width, height)
      setCoverImage(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => toast('图片加载失败')
    img.src = URL.createObjectURL(file)
    e.target.value = ''
  }

  const confirmCreate = async () => {
    if (!name.trim()) {
      toast('请为日记本命名')
      return
    }
    try {
      const j = await createJournal({ name: name.trim(), description: desc.trim(), color, coverImage })
      setModalOpen(false)
      toast(`已立卷《${j.name}》`)
      navigate(`/journal/${j.id}`)
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
        (e as { message?: string })?.message ||
        '未知错误'
      toast('创建失败：' + msg)
    }
  }

  const onDelete = (b: Journal, e: React.MouseEvent) => {
    e.stopPropagation()
    setDeleteTarget(b)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const targetName = deleteTarget.name
    const id = deleteTarget.id
    setDeleteTarget(null)
    await deleteJournal(id)
    toast(`已撕去《${targetName}》全卷`)
  }

  const onOpen = (b: Journal, e: React.MouseEvent) => {
    if (openingBook) return
    const cell = e.currentTarget as HTMLElement
    const bookEl = cell.querySelector<HTMLElement>('[data-book]')
    const rect = (bookEl ?? cell).getBoundingClientRect()
    setOpeningBook({ journal: b, rect })
    window.setTimeout(() => {
      navigate(`/journal/${b.id}`)
    }, 760)
  }

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp)
    const now = new Date()
    const days = Math.floor((now.getTime() - timestamp) / (1000 * 60 * 60 * 24))
    if (days === 0) return '今日'
    if (days === 1) return '昨日'
    if (days < 7) return `${days}日前`
    return `${d.getMonth() + 1}月${d.getDate()}日`
  }

  return (
    <div className="h-[100dvh] w-full overflow-y-auto bg-paper">
      {/* 顶部清爽导航栏：把书架内容提上首屏 */}
      <header className="safe-top sticky top-0 z-30 border-b border-margin-line/60 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-3 px-5 md:px-10">
          {/* 品牌标识 */}
          <div className="flex items-center gap-3">
            <span className="seal-mark h-8 w-8 text-[15px]">墨</span>
            <div className="flex items-baseline gap-2.5">
              <span className="font-cn text-[19px] font-semibold tracking-[0.14em] text-ink">
                墨笺
              </span>
              <span className="hidden text-[12px] tracking-wide text-ink-faded sm:inline">
                纸上记光阴
              </span>
            </div>
          </div>

          {/* 统一高度与形态的工具组 */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setAskOpen(true)}
              title="问书架"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-accent/30 bg-accent/[0.08] px-3 text-[13px] font-medium text-accent transition-all hover:border-accent/55 hover:bg-accent/[0.14]"
            >
              <span className="text-[12px]">✦</span>
              <span>问书架</span>
            </button>
            <button
              type="button"
              onClick={() => setInspirationOpen(true)}
              title="灵感阁"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] border border-margin-line/80 bg-surface/70 px-2.5 text-[13px] text-ink-soft transition-colors hover:border-ink-faded hover:bg-surface hover:text-ink"
            >
              <span className="text-gold">✧</span>
              <span className="hidden sm:inline">灵感</span>
            </button>
            <button
              type="button"
              onClick={() => setThemeOpen(true)}
              title="主题色"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-margin-line/80 bg-surface/70 text-[15px] text-ink-soft transition-colors hover:border-ink-faded hover:bg-surface hover:text-ink"
            >
              ◐
            </button>
            {user && (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                title="个人信息"
                className="avatar-pulse flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-ink font-cn text-[13px] font-medium text-paper transition-opacity hover:opacity-90"
              >
                {initialsOf(user.name)}
              </button>
            )}
            <button type="button" onClick={openModal} className="btn-ink h-9 !px-3.5">
              <span className="text-[15px] leading-none">+</span>
              <span>新立</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1120px] px-5 pb-16 pt-7 md:px-10 md:pt-9">
        {/* 概览信息带 */}
        {journals.length > 0 && (
          <section className="mb-9 grid grid-cols-1 gap-3.5 md:grid-cols-12 md:gap-4">
            {/* 每日一言 */}
            <div className="animate-fadeIn flex flex-col justify-between rounded-[12px] border border-margin-line/70 bg-surface/80 p-4 backdrop-blur-sm md:col-span-5 md:p-5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-[0.12em] text-ink-faded">
                  每日一言
                </span>
                <span className="text-[11px] text-ink-faded/80">— {dailyQuote.author}</span>
              </div>
              <p className="font-cn text-[14.5px] leading-[1.8] text-ink">{dailyQuote.text}</p>
            </div>

            {/* 写作统计 */}
            <div
              className="animate-fadeIn flex flex-col justify-between rounded-[12px] border border-margin-line/70 bg-surface/80 p-4 backdrop-blur-sm md:col-span-3 md:p-5"
              style={{ animationDelay: '0.06s' }}
            >
              <div className="mb-3 text-[11px] font-medium tracking-[0.12em] text-ink-faded">
                写作统计
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="font-cn text-[22px] font-semibold tabular-nums leading-none text-ink">
                    {stats.totalEntries}
                  </div>
                  <div className="mt-1.5 text-[11px] text-ink-faded">则日记</div>
                </div>
                <div>
                  <div className="font-cn text-[22px] font-semibold tabular-nums leading-none text-ink">
                    {stats.streakDays}
                  </div>
                  <div className="mt-1.5 text-[11px] text-ink-faded">日连续</div>
                </div>
                <div>
                  <div className="font-cn text-[22px] font-semibold tabular-nums leading-none text-ink">
                    {stats.totalWords > 9999 ? `${(stats.totalWords / 1000).toFixed(1)}k` : stats.totalWords}
                  </div>
                  <div className="mt-1.5 text-[11px] text-ink-faded">总字数</div>
                </div>
              </div>
            </div>

            {/* 近日所记 */}
            <div
              className="animate-fadeIn flex flex-col justify-between rounded-[12px] border border-margin-line/70 bg-surface/80 p-4 backdrop-blur-sm md:col-span-4 md:p-5"
              style={{ animationDelay: '0.12s' }}
            >
              <div className="mb-2 text-[11px] font-medium tracking-[0.12em] text-ink-faded">
                近日所记
              </div>
              {stats.recent.length > 0 ? (
                <div className="space-y-1">
                  {stats.recent.map((e) => (
                    <button
                      key={e.entryId}
                      type="button"
                      onClick={() => navigate(`/journal/${e.journalId}/entry/${e.entryId}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-[6px] px-2 py-1 text-left transition-colors hover:bg-paper-deep/75"
                    >
                      <span className="truncate font-cn text-[13px] text-ink-soft hover:text-ink">
                        {e.title}
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-ink-faded">
                        {formatDate(e.date)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-ink-faded">尚未落笔，静待第一篇</p>
              )}
            </div>
          </section>
        )}

        {/* 书架区标题 */}
        <div className="mb-5 flex items-baseline justify-between">
          <div className="flex items-baseline gap-3">
            <h1 className="font-cn text-[20px] font-semibold tracking-wide text-ink md:text-[22px]">
              我的书架
            </h1>
            <span className="text-[12px] tabular-nums text-ink-faded">
              {journals.length} 卷 · {stats.totalEntries} 则
            </span>
          </div>
        </div>

        {/* 书卡网格 + 极简建筑感托台 */}
        <main
          className={`grid grid-cols-2 gap-x-4 sm:grid-cols-3 sm:gap-x-7 md:grid-cols-[repeat(auto-fill,minmax(204px,1fr))] md:gap-x-8 ${
            journals.length > 0 ? 'shelf-grid' : ''
          }`}
        >
          {journals.length === 0 ? (
            <div className="col-span-full flex flex-col items-center rounded-[16px] border border-dashed border-margin-line bg-surface/50 px-6 py-16 text-center">
              <div className="seal-mark mb-4 h-12 w-12 text-[22px] opacity-90">墨</div>
              <h3 className="mb-2 font-cn text-lg font-semibold text-ink">书架空空，静待第一卷</h3>
              <p className="mb-6 max-w-[280px] text-[13px] leading-relaxed text-ink-faded">
                新建一本日记，把日常所思、读书笔记与灵感片段安放于此。
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={openModal} className="btn-ink">
                  + 立第一卷
                </button>
                <button
                  type="button"
                  onClick={() => setInspirationOpen(true)}
                  className="btn-ghost"
                >
                  <span className="text-gold">✧</span> 前往灵感阁
                </button>
              </div>
            </div>
          ) : (
            journals.map((b, idx) => {
              const isHidden = openingBook?.journal.id === b.id
              return (
                <div
                  key={b.id}
                  onClick={(e) => onOpen(b, e)}
                  className="shelf-cell group animate-bookIn cursor-pointer"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <div
                    className={`relative ${isHidden ? 'opacity-0' : ''}`}
                    style={{ perspective: '1000px' }}
                  >
                    <button
                      type="button"
                      onClick={(e) => onDelete(b, e)}
                      title="删除此卷"
                      aria-label={`删除《${b.name}》`}
                      className="absolute -right-2 -top-2 z-[5] flex h-6 w-6 items-center justify-center rounded-full border border-margin-line bg-surface text-[14px] leading-none text-ink-soft opacity-0 shadow-sm transition-all hover:border-accent hover:bg-accent hover:text-on-accent group-hover:opacity-100"
                    >
                      ×
                    </button>
                    <div
                      data-book
                      className="shelf-book transition-transform duration-300 ease-out group-hover:-translate-y-2 group-hover:[transform:rotateY(-6deg)]"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      <BookCover journal={b} />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </main>
      </div>

      {/* 新建日记本弹层 */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="新立一卷"
        subtitle="为新的文字选定名称与封面"
      >
        <div className="space-y-4">
          <div>
            <label className="modal-label">日记本名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirmCreate()}
              placeholder="例如：随想录、旅次手记"
              autoFocus
              className="modal-input"
            />
          </div>
          <div>
            <label className="modal-label">题记（可选）</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirmCreate()}
              placeholder="一句话简介"
              className="modal-input"
            />
          </div>
          <div>
            <label className="modal-label">封面色</label>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              {BOOK_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.name}
                  onClick={() => setColor(c.value)}
                  className={`h-8 w-8 rounded-full transition-all ${
                    color === c.value
                      ? 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ background: c.value }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="modal-label">封面图（可选）</label>
            <div className="mt-1.5 flex items-center gap-3.5">
              <div
                className="relative flex h-[60px] w-[80px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-margin-line"
                style={{ background: color }}
              >
                {coverImage ? (
                  <img src={coverImage} alt="封面预览" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[11px] text-white/60">预览</span>
                )}
              </div>
              <div className="flex flex-col items-start gap-1.5">
                <div className="flex items-center gap-2">
                  <label className="btn-ghost cursor-pointer !px-3 !py-1.5 text-[12px]">
                    选取图像
                    <input type="file" accept="image/*" onChange={onPickCover} className="hidden" />
                  </label>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage(null)}
                      className="text-[12px] text-ink-faded hover:text-accent"
                    >
                      移除
                    </button>
                  )}
                </div>
                <span className="text-[11px] text-ink-faded">
                  图片将嵌于封面中央，保留封面色边框
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">
            取消
          </button>
          <button type="button" onClick={confirmCreate} className="btn-ink">
            立卷
          </button>
        </div>
      </Modal>

      <AskShelfModal open={askOpen} onClose={() => setAskOpen(false)} />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <ThemeModal open={themeOpen} onClose={() => setThemeOpen(false)} />
      <InspirationModal
        open={inspirationOpen}
        onClose={() => setInspirationOpen(false)}
        targetJournalId={journals[0]?.id}
        targetChapterId={journals[0]?.chapters?.[0]?.id}
      />
      {openingBook && (
        <OpeningBookOverlay journal={openingBook.journal} startRect={openingBook.rect} />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="撕去此卷"
        message={deleteTarget ? `确定撕去《${deleteTarget.name}》全卷？此操作不可恢复。` : ''}
        confirmText="撕去"
        cancelText="留着"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <BeianFooter className="pb-6" />
    </div>
  )
}

/** 计算连续写作天数 */
function calculateStreak(dates: number[]): number {
  if (dates.length === 0) return 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayTime = today.getTime()

  const daySet = new Set<string>()
  for (const d of dates) {
    const date = new Date(d)
    date.setHours(0, 0, 0, 0)
    daySet.add(date.getTime().toString())
  }

  let streak = 0
  let currentDay = todayTime

  while (daySet.has(currentDay.toString())) {
    streak++
    currentDay -= 24 * 60 * 60 * 1000
  }

  return streak
}
