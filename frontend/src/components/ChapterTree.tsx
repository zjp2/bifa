import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useJournalStore } from '@/store/journalStore'
import { useUIStore } from '@/store/uiStore'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import { IconBack } from '@/components/icons'
import type { Chapter, Journal } from '@/types'

interface Props {
  journal: Journal
  /** 移动端选中条目后关闭抽屉 */
  onNavigate?: () => void
  /** 打开主题色弹层 */
  onOpenTheme?: () => void
  /** 桌面端收起侧栏 */
  onCollapseSidebar?: () => void
}

/** 章节目录树：纸感同色系侧栏，层次克制清晰 */
export default function ChapterTree({
  journal,
  onNavigate,
  onOpenTheme,
  onCollapseSidebar,
}: Props) {
  const navigate = useNavigate()
  const { entryId } = useParams()
  const toast = useUIStore((s) => s.toast)
  const collapsed = useJournalStore((s) => s.collapsedChapters)
  const toggleChapter = useJournalStore((s) => s.toggleChapter)
  const createChapter = useJournalStore((s) => s.createChapter)
  const renameChapter = useJournalStore((s) => s.renameChapter)
  const deleteChapter = useJournalStore((s) => s.deleteChapter)
  const createEntry = useJournalStore((s) => s.createEntry)
  const deleteEntry = useJournalStore((s) => s.deleteEntry)

  const [newChapterOpen, setNewChapterOpen] = useState(false)
  const [chapterName, setChapterName] = useState('')
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null)
  const [renameVal, setRenameVal] = useState('')
  const [confirmState, setConfirmState] = useState<
    | { type: 'chapter'; id: string; name: string; entryCount: number }
    | { type: 'entry'; id: string }
    | null
  >(null)

  const openNewChapter = () => {
    setChapterName('')
    setNewChapterOpen(true)
  }

  const confirmNewChapter = async () => {
    if (!chapterName.trim()) {
      toast('请为章节命名')
      return
    }
    const c = await createChapter(journal.id, chapterName.trim())
    setNewChapterOpen(false)
    if (c) toast(`已建章"${c.name}"`)
  }

  const openRename = (c: Chapter) => {
    setRenameTarget({ id: c.id, name: c.name })
    setRenameVal(c.name)
    setRenameOpen(true)
  }

  const confirmRename = async () => {
    if (!renameTarget) return
    if (!renameVal.trim()) {
      toast('名称不可为空')
      return
    }
    await renameChapter(renameTarget.id, renameVal.trim())
    setRenameOpen(false)
    toast('已更名')
  }

  const onDeleteChapter = (c: Chapter, e: React.MouseEvent) => {
    e.stopPropagation()
    setConfirmState({ type: 'chapter', id: c.id, name: c.name, entryCount: c.entries.length })
  }

  const onAddEntry = async (c: Chapter, e: React.MouseEvent) => {
    e.stopPropagation()
    const entry = await createEntry(journal.id, c.id)
    if (entry) {
      if (collapsed[c.id]) toggleChapter(c.id)
      navigate(`/journal/${journal.id}/entry/${entry.id}`)
      onNavigate?.()
    }
  }

  const onEntryClick = (entryIdVal: string) => {
    navigate(`/journal/${journal.id}/entry/${entryIdVal}`)
    onNavigate?.()
  }

  const onDeleteEntry = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setConfirmState({ type: 'entry', id })
  }

  const handleConfirmDelete = async () => {
    if (!confirmState) return
    if (confirmState.type === 'chapter') {
      const { id, name } = confirmState
      setConfirmState(null)
      await deleteChapter(id)
      toast(`已删除章节"${name}"`)
    } else {
      const { id } = confirmState
      setConfirmState(null)
      await deleteEntry(id)
      if (entryId === id) navigate(`/journal/${journal.id}`)
      toast('已撕去此页')
    }
  }

  const desc = journal.desc || journal.description

  return (
    <div className="flex h-full flex-col text-ink">
      {/* 顶部返回与收起栏 */}
      <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-[7px] px-2 py-1 text-[12px] font-medium text-ink-soft transition-colors hover:bg-paper/80 hover:text-ink"
        >
          <IconBack className="text-[14px]" />
          <span>返回书架</span>
        </Link>
        {onCollapseSidebar && (
          <button
            type="button"
            onClick={onCollapseSidebar}
            title="收起目录（专注模式）"
            aria-label="收起目录"
            className="flex h-7 w-7 items-center justify-center rounded-[7px] text-[13px] text-ink-faded transition-colors hover:bg-paper/80 hover:text-ink"
          >
            ⇤
          </button>
        )}
      </div>

      {/* 书卷标题区 */}
      <div className="border-b border-margin-line/70 px-5 pb-4 pt-2">
        <div className="flex items-center gap-2.5">
          <span
            className="h-5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: journal.color }}
          />
          <h2 className="truncate font-cn text-[18px] font-semibold leading-snug text-ink">
            {journal.name}
          </h2>
        </div>
        {desc && <p className="mt-1.5 line-clamp-2 pl-4 text-[12px] leading-relaxed text-ink-faded">{desc}</p>}
      </div>

      {/* 目录标题 + 新建章节按钮 */}
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <span className="text-[11px] font-medium tracking-[0.12em] text-ink-faded">章节目录</span>
        <button
          type="button"
          onClick={openNewChapter}
          title="新建章节"
          className="flex h-6 w-6 items-center justify-center rounded-[6px] border border-margin-line bg-surface/80 text-[15px] leading-none text-ink-soft transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
        >
          +
        </button>
      </div>

      {/* 章节列表 */}
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {journal.chapters.length === 0 ? (
          <div className="px-4 py-10 text-center text-[12px] leading-relaxed text-ink-faded">
            尚无章节
            <br />
            点击右上角「+」新建一章
          </div>
        ) : (
          journal.chapters.map((c, idx) => {
            const isCollapsed = !!collapsed[c.id]
            return (
              <div
                key={c.id}
                className="mb-1.5 animate-slideInLeft"
                style={{ animationDelay: `${idx * 0.03}s` }}
              >
                {/* 章节头 */}
                <div
                  onClick={() => toggleChapter(c.id)}
                  className="group flex cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 py-2 transition-colors hover:bg-paper/75"
                >
                  <span
                    className="w-3.5 shrink-0 text-center text-[11px] text-ink-faded transition-transform duration-200"
                    style={{ transform: isCollapsed ? 'rotate(-90deg)' : 'none' }}
                  >
                    ▾
                  </span>
                  <span className="flex-1 truncate font-cn text-[13.5px] font-medium text-ink">
                    {c.name}
                  </span>
                  <span className="text-[11px] tabular-nums text-ink-faded group-hover:hidden">
                    {c.entries.length}
                  </span>
                  <span className="hidden items-center gap-0.5 group-hover:flex">
                    <button
                      type="button"
                      onClick={(e) => onAddEntry(c, e)}
                      title="新建一则"
                      className="flex h-5 w-5 items-center justify-center rounded-[5px] text-[13px] leading-none text-ink-soft hover:bg-surface hover:text-accent"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openRename(c)
                      }}
                      title="重命名"
                      className="flex h-5 w-5 items-center justify-center rounded-[5px] text-[11px] leading-none text-ink-soft hover:bg-surface hover:text-ink"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onDeleteChapter(c, e)}
                      title="删除章节"
                      className="flex h-5 w-5 items-center justify-center rounded-[5px] text-[13px] leading-none text-ink-soft hover:bg-surface hover:text-accent"
                    >
                      ×
                    </button>
                  </span>
                </div>

                {/* 条目列表 */}
                <div
                  className="overflow-hidden transition-[max-height] duration-300"
                  style={{
                    maxHeight: isCollapsed ? 0 : 2000,
                    marginLeft: '14px',
                    paddingLeft: '12px',
                    borderLeft: '1px solid rgb(var(--margin-line-rgb) / 0.75)',
                  }}
                >
                  <div className="space-y-0.5 py-1">
                    {c.entries.length === 0 ? (
                      <div className="px-2.5 py-1.5 text-[12px] text-ink-faded/75">暂无篇章</div>
                    ) : (
                      c.entries.map((en) => {
                        const active = en.id === entryId
                        return (
                          <div
                            key={en.id}
                            onClick={() => onEntryClick(en.id)}
                            className={`group relative flex cursor-pointer items-center gap-2 rounded-[7px] px-2.5 py-1.5 transition-all ${
                              active
                                ? 'bg-surface font-medium text-ink shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-margin-line/70'
                                : 'text-ink-soft hover:bg-paper/75 hover:text-ink'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                                active ? 'bg-accent' : 'bg-ink-faded/40'
                              }`}
                            />
                            <span className="flex-1 truncate font-cn text-[13px]">
                              {en.title || '无题'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => onDeleteEntry(en.id, e)}
                              title="删除"
                              className="px-1 text-[13px] leading-none text-ink-faded opacity-0 transition-opacity hover:text-accent group-hover:opacity-100"
                            >
                              ×
                            </button>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* 底部主题切换 */}
      {onOpenTheme && (
        <div className="border-t border-margin-line/70 p-3.5">
          <button
            type="button"
            onClick={onOpenTheme}
            className="flex w-full items-center justify-between rounded-[8px] border border-margin-line/75 bg-surface/65 px-3 py-2 text-[12px] font-medium text-ink-soft transition-colors hover:border-ink-faded hover:bg-surface hover:text-ink"
          >
            <span className="flex items-center gap-2">
              <span className="text-[14px]">◐</span>
              <span>主题外观</span>
            </span>
            <span className="text-[11px] text-ink-faded">切换</span>
          </button>
        </div>
      )}

      {/* 新建章节弹层 */}
      <Modal open={newChapterOpen} onClose={() => setNewChapterOpen(false)} title="新建章节">
        <div>
          <label className="modal-label">章节名</label>
          <input
            type="text"
            value={chapterName}
            onChange={(e) => setChapterName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && confirmNewChapter()}
            placeholder="例如：春日随笔、京都之行"
            autoFocus
            className="modal-input"
          />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={() => setNewChapterOpen(false)} className="btn-ghost">
            取消
          </button>
          <button type="button" onClick={confirmNewChapter} className="btn-ink">
            建章
          </button>
        </div>
      </Modal>

      {/* 重命名弹层 */}
      <Modal open={renameOpen} onClose={() => setRenameOpen(false)} title="重命名章节">
        <div>
          <label className="modal-label">章节名</label>
          <input
            type="text"
            value={renameVal}
            onChange={(e) => setRenameVal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && confirmRename()}
            autoFocus
            className="modal-input"
          />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={() => setRenameOpen(false)} className="btn-ghost">
            取消
          </button>
          <button type="button" onClick={confirmRename} className="btn-ink">
            确定
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.type === 'chapter' ? '删除章节' : '撕去此页'}
        message={
          confirmState?.type === 'chapter'
            ? `删除章节"${confirmState.name}"及 ${confirmState.entryCount} 则？此操作不可恢复。`
            : confirmState
              ? '撕去此页？此操作不可恢复。'
              : ''
        }
        confirmText="删除"
        cancelText="取消"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}
