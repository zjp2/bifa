import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import BeianFooter from '@/components/BeianFooter'

type Mode = 'login' | 'register'

export default function LoginPage() {
  const navigate = useNavigate()
  const toast = useUIStore((s) => s.toast)
  const { login, register, enterGuest, loading } = useAuthStore()
  const user = useAuthStore((s) => s.user)

  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  const submit = async () => {
    setError('')
    if (mode === 'register' && !name.trim()) {
      setError('请填写你的姓名')
      return
    }
    if (!email.trim() || !email.includes('@')) {
      setError('请填写有效邮箱')
      return
    }
    if (password.length < 4) {
      setError('密码至少 4 位')
      return
    }
    try {
      if (mode === 'register') {
        await register(name.trim(), email.trim(), password)
        toast(`欢迎入册，${name.trim()}`)
      } else {
        await login(email.trim(), password)
        toast('已登记入册')
      }
      navigate('/', { replace: true })
    } catch (e) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        '登录失败，请稍后再试（或以访客身份进入）'
      setError(msg)
    }
  }

  const onGuest = () => {
    enterGuest()
    toast('欢迎，过客')
    navigate('/', { replace: true })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') submit()
  }

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center overflow-y-auto bg-paper p-5">
      <div className="animate-slideUp w-full max-w-[400px] rounded-[18px] border border-margin-line/80 bg-surface p-8 shadow-card sm:p-9">
        {/* 品牌标识 */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="seal-mark mb-3.5 h-12 w-12 text-[22px]">墨</div>
          <h1 className="font-cn text-[24px] font-semibold tracking-[0.16em] text-ink">墨笺</h1>
          <p className="mt-1 text-[12px] text-ink-faded">笔墨随心动 · 纸上记光阴</p>
        </div>

        {/* 分段式模式切换 */}
        <div className="mb-6 grid grid-cols-2 rounded-[10px] border border-margin-line/70 bg-paper/70 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError('')
            }}
            className={`rounded-[7px] py-1.5 text-[13px] font-medium transition-all ${
              mode === 'login'
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-faded hover:text-ink-soft'
            }`}
          >
            登录
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError('')
            }}
            className={`rounded-[7px] py-1.5 text-[13px] font-medium transition-all ${
              mode === 'register'
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-faded hover:text-ink-soft'
            }`}
          >
            注册新册
          </button>
        </div>

        {/* 表单 */}
        <div className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="modal-label">姓名</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={onKey}
                placeholder="请输入你的名字"
                autoComplete="name"
                className="modal-input"
              />
            </div>
          )}

          <div>
            <label className="modal-label">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={onKey}
              placeholder="name@example.com"
              autoComplete="email"
              className="modal-input"
            />
          </div>

          <div>
            <label className="modal-label">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={onKey}
              placeholder="至少 4 位"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="modal-input"
            />
          </div>
        </div>

        {/* 错误槽位 */}
        {error && (
          <div className="mt-4 rounded-[8px] border border-accent/25 bg-accent/[0.08] px-3 py-2 text-[12.5px] text-accent">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={submit}
            disabled={loading}
            className="btn-ink h-10 w-full disabled:opacity-65"
          >
            {loading ? '请稍候…' : mode === 'login' ? '进入书房' : '立册并进入'}
          </button>
          <button type="button" onClick={onGuest} className="btn-ghost h-10 w-full">
            以访客身份体验
          </button>
        </div>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-ink-faded">
          访客模式数据仅保存于本地浏览器 ·{' '}
          <kbd className="rounded border border-margin-line bg-paper px-1 py-px font-mono text-[10px] text-ink-soft">
            ⌘/Ctrl + S
          </kbd>{' '}
          随时存稿
        </p>
        <BeianFooter className="!py-0 mt-1" />
      </div>
    </div>
  )
}
