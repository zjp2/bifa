import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useJournalStore } from '@/store/journalStore'
import Modal from './Modal'
import { initialsOf } from '@/utils'

interface Props {
  open: boolean
  onClose: () => void
}

/** 个人信息弹层 */
export default function ProfileModal({ open, onClose }: Props) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isGuest = useAuthStore((s) => s.isGuest)
  const logout = useAuthStore((s) => s.logout)
  const journals = useJournalStore((s) => s.journals)

  const journalCount = journals.length
  const chapterCount = journals.reduce((s, j) => s + j.chapters.length, 0)
  const entryCount = journals.reduce(
    (s, j) => s + j.chapters.reduce((c, ch) => c + ch.entries.length, 0),
    0,
  )

  const onLogout = () => {
    logout()
    onClose()
    navigate('/login', { replace: true })
  }

  if (!user) return null

  return (
    <Modal open={open} onClose={onClose} title="个人档案">
      {/* 用户卡 */}
      <div className="mb-5 flex items-center gap-3.5 rounded-[12px] border border-margin-line/75 bg-paper/60 p-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-ink font-cn text-lg font-medium text-paper">
          {initialsOf(user.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-cn text-[16px] font-semibold text-ink">{user.name}</span>
            {isGuest && (
              <span className="rounded-full bg-accent/10 px-2 py-px text-[10px] font-medium text-accent">
                访客
              </span>
            )}
          </div>
          <div className="truncate text-[12px] text-ink-faded">{user.email || '本地模式'}</div>
        </div>
      </div>

      {/* 书架统计 */}
      <div className="mb-5">
        <div className="modal-label">我的书架</div>
        <div className="grid grid-cols-3 gap-2.5">
          <Stat label="日记本" value={journalCount} />
          <Stat label="章节" value={chapterCount} />
          <Stat label="篇章" value={entryCount} />
        </div>
        <button
          type="button"
          onClick={() => {
            onClose()
            navigate('/')
          }}
          className="btn-ghost mt-3 w-full"
        >
          前往书架 →
        </button>
      </div>

      <div className="flex justify-end border-t border-margin-line/70 pt-4">
        <button
          type="button"
          onClick={onLogout}
          className="rounded-[8px] px-3 py-1.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/10"
        >
          退出登录
        </button>
      </div>
    </Modal>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[10px] border border-margin-line/70 bg-paper/55 px-2 py-2.5 text-center">
      <div className="font-cn text-xl font-semibold tabular-nums text-ink">{value}</div>
      <div className="mt-0.5 text-[11px] text-ink-faded">{label}</div>
    </div>
  )
}
