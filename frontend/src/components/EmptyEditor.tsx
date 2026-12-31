import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useJournalStore } from '@/store/journalStore'
import { useUIStore } from '@/store/uiStore'
import InspirationModal from './InspirationModal'
import { getDailyQuote } from '@/data/quotes'

/** 书内页未选中条目时的空状态 */
export default function EmptyEditor() {
  const { journalId } = useParams()
  const navigate = useNavigate()
  const journals = useJournalStore((s) => s.journals)
  const createChapter = useJournalStore((s) => s.createChapter)
  const createEntry = useJournalStore((s) => s.createEntry)
  const toast = useUIStore((s) => s.toast)

  const [inspirationOpen, setInspirationOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const dailyQuote = getDailyQuote()

  const journal = journals.find((j) => j.id === journalId)
  const firstChapter = journal?.chapters[0]

  const handleQuickCreate = async () => {
    if (!journalId) return
    setCreating(true)
    try {
      let chapterId = firstChapter?.id
      if (!chapterId) {
        const newChapter = await createChapter(journalId, '新章节')
        chapterId = newChapter?.id
      }
      if (chapterId) {
        const entry = await createEntry(journalId, chapterId, {
          title: '新的一页',
          date: Date.now(),
          content: '',
          tags: [],
        })
        if (entry) {
          toast('已开启新的一页')
          navigate(`/journal/${journalId}/entry/${entry.id}`)
        }
      }
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
      <div className="animate-fadeIn mb-6 flex flex-col items-center">
        <div className="seal-mark mb-4 h-11 w-11 text-[19px] opacity-90">墨</div>
        <h3 className="mb-2 font-cn text-xl font-semibold text-ink">静待落笔之时</h3>
        <p className="max-w-[320px] text-[13px] leading-relaxed text-ink-faded">
          从左侧目录选取一篇继续书写，或开启新的一页。
        </p>
      </div>

      {/* 每日一言 */}
      <div className="animate-fadeIn mb-7 max-w-[360px] rounded-[12px] border border-margin-line/70 bg-surface/75 px-5 py-3.5 text-left">
        <p className="font-cn text-[13.5px] leading-[1.8] text-ink-soft">{dailyQuote.text}</p>
        <p className="mt-1.5 text-right text-[11px] text-ink-faded">— {dailyQuote.author}</p>
      </div>

      {/* 操作按钮 */}
      <div className="animate-fadeIn flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleQuickCreate}
          disabled={creating}
          className="btn-ink min-w-[140px] disabled:opacity-60"
        >
          {creating ? '创建中…' : '✎ 新开一则'}
        </button>
        <button
          type="button"
          onClick={() => setInspirationOpen(true)}
          className="btn-ghost min-w-[140px]"
        >
          <span className="text-gold">✧</span> 前往灵感阁
        </button>
      </div>

      <InspirationModal
        open={inspirationOpen}
        onClose={() => setInspirationOpen(false)}
        targetJournalId={journal?.id}
        targetChapterId={firstChapter?.id}
      />
    </div>
  )
}
