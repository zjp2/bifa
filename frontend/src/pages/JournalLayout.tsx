import { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useJournalStore } from '@/store/journalStore'
import ChapterTree from '@/components/ChapterTree'
import ProfileModal from '@/components/ProfileModal'
import ThemeModal from '@/components/ThemeModal'
import { IconBack, IconMenu } from '@/components/icons'
import { initialsOf } from '@/utils'

/** 书内页布局：左侧同色系可折叠目录栏 + 右侧专注编辑区 */
export default function JournalLayout() {
  const navigate = useNavigate()
  const { journalId } = useParams()
  const user = useAuthStore((s) => s.user)
  const journals = useJournalStore((s) => s.journals)

  const journal = journals.find((j) => j.id === journalId)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [profileOpen, setProfileOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)

  useEffect(() => {
    setDrawerOpen(false)
  }, [journalId])

  if (!journal) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-paper text-ink-faded">
        <div className="seal-mark h-11 w-11 text-lg opacity-85">墨</div>
        <p className="font-cn text-sm text-ink-soft">
          {journals.length === 0 ? '正在展开卷帙……' : '此卷已不存在'}
        </p>
        <button type="button" onClick={() => navigate('/')} className="btn-ghost">
          ← 返回书架
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-paper">
      {/* 桌面可折叠侧栏 */}
      <aside
        className={`relative h-full shrink-0 overflow-hidden border-r border-margin-line/70 bg-paper-deep/65 transition-[width,opacity] duration-250 ease-out max-md:hidden ${
          sidebarOpen ? 'w-[280px] opacity-100' : 'w-0 border-r-0 opacity-0'
        }`}
      >
        <div className="h-full w-[280px]">
          <ChapterTree
            journal={journal}
            onOpenTheme={() => setThemeOpen(true)}
            onCollapseSidebar={() => setSidebarOpen(false)}
          />
        </div>
      </aside>

      {/* 右侧编辑区 */}
      <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-paper animate-pageReveal">
        {/* 移动端顶栏 */}
        <header className="safe-top sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between border-b border-margin-line/65 bg-paper/90 px-3.5 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-[8px] text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
            aria-label="目录菜单"
          >
            <IconMenu className="text-lg" />
          </button>
          <div className="max-w-[55%] truncate font-cn text-[16px] font-semibold text-ink">
            {journal.name}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setThemeOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-margin-line/80 bg-surface/70 text-[14px] text-ink-soft transition-colors hover:text-ink"
              title="主题色"
              aria-label="主题色"
            >
              ◐
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="avatar-pulse flex h-8 w-8 items-center justify-center rounded-[8px] bg-ink font-cn text-[12px] font-medium text-paper"
              title="个人信息"
            >
              {initialsOf(user?.name)}
            </button>
          </div>
        </header>

        {/* 桌面端侧栏收起时的悬浮工具入口 */}
        {!sidebarOpen && (
          <div className="absolute left-5 top-5 z-20 hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              title="展开目录"
              className="btn-topbar"
            >
              <IconMenu className="text-sm" />
              <span>目录</span>
            </button>
            <Link to="/" className="btn-topbar">
              <IconBack className="text-sm" />
              <span>书架</span>
            </Link>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </section>

      {/* 移动端抽屉 */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[90] md:hidden">
          <div
            className="animate-backdropIn absolute inset-0 bg-black/45 backdrop-blur-[3px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute bottom-0 left-0 top-0 flex w-[82%] max-w-[300px] flex-col border-r border-margin-line bg-paper-deep shadow-[12px_0_40px_rgba(0,0,0,0.2)]">
            <ChapterTree
              journal={journal}
              onNavigate={() => setDrawerOpen(false)}
              onOpenTheme={() => {
                setDrawerOpen(false)
                setThemeOpen(true)
              }}
            />
          </aside>
        </div>
      )}

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <ThemeModal open={themeOpen} onClose={() => setThemeOpen(false)} />
    </div>
  )
}
