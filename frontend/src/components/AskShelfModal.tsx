import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from './Modal'
import { aiApi } from '@/api'
import { useAuthStore } from '@/store/authStore'
import { useJournalStore } from '@/store/journalStore'
import type { AskCitation, AskHistoryItem } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
}

const EXAMPLES = [
  '我之前记过 Prisma 怎么连接数据库吗？',
  '春天夜里下雨那篇写了什么？',
  '初春夜里读的那本书叫什么？',
]

/** 行内标注：[1] 排成上标引用，**加粗** 排成强调 */
function renderInline(text: string) {
  return text.split(/(\[\d+\]|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (/^\[\d+\]$/.test(part)) {
      return (
        <sup key={i} className="mx-0.5 font-latin text-[11px] font-semibold text-accent">
          {part}
        </sup>
      )
    }
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <span key={i}>{part}</span>
  })
}

/** 把模型回答按段落、小标题与列表排开 */
function renderAnswer(text: string) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let items: string[] = []
  let ordered = false

  const flushList = () => {
    if (items.length === 0) return
    const key = 'list-' + blocks.length
    const className = 'my-1.5 list-inside space-y-1 pl-1 font-cn text-[14px] leading-[1.9]'
    blocks.push(
      ordered ? (
        <ol key={key} className={className + ' list-decimal'}>
          {items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>
      ) : (
        <ul key={key} className={className + ' list-disc'}>
          {items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      ),
    )
    items = []
  }

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      flushList()
      continue
    }
    const bullet = line.match(/^[-*•]\s+(.*)$/)
    const numbered = line.match(/^\d+[.、]\s+(.*)$/)
    if (bullet || numbered) {
      const nextOrdered = !!numbered
      if (items.length > 0 && nextOrdered !== ordered) flushList()
      ordered = nextOrdered
      items.push(bullet ? bullet[1] : numbered![1])
      continue
    }
    flushList()
    const heading = line.match(/^\*\*(.+?)\*\*$/) ?? line.match(/^#{1,4}\s+(.*)$/)
    if (heading) {
      blocks.push(
        <h4 key={'h-' + blocks.length} className="mb-1 mt-3 font-cn text-[14px] font-semibold text-ink first:mt-0">
          {renderInline(heading[1])}
        </h4>,
      )
    } else {
      blocks.push(
        <p key={'p-' + blocks.length} className="my-1 first:mt-0 last:mb-0">
          {renderInline(line)}
        </p>,
      )
    }
  }
  flushList()
  return blocks
}

/** 标题本身已带书名号时不再重复包一层 */
function bookTitle(title: string | null) {
  const t = (title || '无题').trim()
  return t.includes('《') ? t : '《' + t + '》'
}

function errorText(e: unknown, fallback = '提问失败，请稍后再试。'): string {
  const err = e as {
    code?: string
    response?: { status?: number; data?: { message?: string | string[] } }
  }
  if (!err?.response) return '连不上后端服务，请确认后端已在 3001 端口启动。'
  const { status, data } = err.response
  const msg = data?.message
  if (Array.isArray(msg)) return msg.join('；')
  if (typeof msg === 'string' && msg.trim()) return msg
  if (status === 401) return '登录状态已失效，请重新登录后再问书架。'
  if (status === 503) return '问答模型尚未配置，请检查后端 .env 里的模型设置。'
  return fallback
}

/** 历史列表里的时间：今日 / 昨日带时分，更早只到月日 */
function formatWhen(iso: string) {
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return ''
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const clock = pad(t.getHours()) + ':' + pad(t.getMinutes())
  if (t.toDateString() === now.toDateString()) return '今日 ' + clock
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (t.toDateString() === yesterday.toDateString()) return '昨日 ' + clock
  return t.getMonth() + 1 + '月' + t.getDate() + '日'
}

/** 列表里的一句话摘要：去掉引用编号与加粗记号 */
function snippet(answer: string) {
  return answer
    .replace(/\[\d+\]/g, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 回答 + 出处，本次问答与历史记录共用同一套排版 */
function AnswerBlock({
  answer,
  mode,
  citations,
  onCitation,
}: {
  answer: string
  mode: 'hybrid' | 'keyword' | null
  citations: AskCitation[]
  onCitation: (c: AskCitation) => void
}) {
  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <span className="font-latin text-xs text-gold">❦</span>
        <span className="font-latin text-[11px] italic uppercase tracking-[3px] text-ink-faded">
          答 · Answer
        </span>
        {mode && (
          <span className="ml-auto rounded-book border border-margin-line px-1.5 py-px font-latin text-[10px] italic text-ink-faded">
            {mode === 'hybrid' ? '混合检索' : '关键词检索'}
          </span>
        )}
      </div>
      <div className="whitespace-pre-wrap rounded-book border border-margin-line bg-[rgba(255,251,240,0.7)] px-4 py-3 font-cn text-[14px] leading-[1.9] text-ink">
        {renderAnswer(answer)}
      </div>

      {citations.length > 0 && (
        <div className="mt-4">
          <div className="modal-label mb-2">
            <span className="mr-1.5 text-gold">§</span> 引 · 出处（点击翻开原文）
          </div>
          <div className="flex flex-col gap-2">
            {citations.map((c) => (
              <button
                key={c.entryId + '-' + c.index}
                type="button"
                onClick={() => onCitation(c)}
                className="group flex w-full gap-3 rounded-book border border-margin-line bg-[rgba(255,251,240,0.55)] px-3 py-2.5 text-left transition-colors hover:border-gold hover:bg-[rgba(154,123,58,0.09)]"
              >
                <span className="shrink-0 font-latin text-[13px] font-semibold text-gold">
                  [{c.index}]
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="truncate font-cn text-[13px] font-semibold text-ink group-hover:text-accent">
                      {bookTitle(c.title)}
                    </span>
                    <span className="shrink-0 font-latin text-[11px] italic text-ink-faded">
                      {c.journal} · {c.chapter} · {c.date}
                    </span>
                  </span>
                  <span className="mt-0.5 line-clamp-2 block font-cn text-[12px] leading-relaxed text-ink-soft">
                    {c.text}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-3 font-latin text-[11px] italic leading-relaxed text-ink-faded">
        回答只依据上面检索到的日记片段；片段不够时会直接说明，不编造。
      </p>
    </>
  )
}

/** 问书架：调用后端 /ai/ask，先检索日记片段，再带出处作答；问答记录落库，可在「历史记录」里回看 */
export default function AskShelfModal({ open, onClose }: Props) {
  const navigate = useNavigate()
  const token = useAuthStore((s) => s.token)
  const isGuest = useAuthStore((s) => s.isGuest)
  const logout = useAuthStore((s) => s.logout)
  const journals = useJournalStore((s) => s.journals)

  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [answer, setAnswer] = useState('')
  const [citations, setCitations] = useState<AskCitation[]>([])
  const [mode, setMode] = useState<'hybrid' | 'keyword' | null>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // 历史记录
  const [view, setView] = useState<'ask' | 'history'>('ask')
  const [history, setHistory] = useState<AskHistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const loggedIn = !!token && !isGuest

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    setHistoryError('')
    try {
      setHistory(await aiApi.history())
    } catch (e) {
      setHistoryError(errorText(e, '历史记录读取失败，请稍后再试。'))
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setError('')
    setView('ask')
    setConfirmClear(false)
    if (loggedIn) void loadHistory()
  }, [open, loggedIn, loadHistory])

  const ask = async (raw?: string) => {
    if (loading) return
    const q = (raw ?? question).trim()
    if (!q) {
      setError('先写下一个想问的问题。')
      inputRef.current?.focus()
      return
    }
    if (q.length > 500) {
      setError('问题请控制在 500 字以内。')
      return
    }
    setQuestion(q)
    setLoading(true)
    setError('')
    setAnswer('')
    setCitations([])
    setMode(null)
    setView('ask')
    try {
      const res = await aiApi.ask({ question: q })
      setAnswer(res.answer)
      setCitations(res.citations ?? [])
      setMode(res.mode ?? null)
      // 后端落库后会带回记录 id，直接插到历史列表最前
      if (res.id) {
        const item: AskHistoryItem = {
          id: res.id,
          question: q,
          answer: res.answer,
          citations: res.citations ?? [],
          mode: res.mode ?? null,
          createdAt: res.createdAt ?? new Date().toISOString(),
        }
        setHistory((prev) => [item, ...prev.filter((h) => h.id !== item.id)])
      }
    } catch (e) {
      setError(errorText(e))
    } finally {
      setLoading(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void ask()
    }
  }

  const removeOne = async (id: string) => {
    try {
      await aiApi.removeHistory(id)
      setHistory((prev) => prev.filter((h) => h.id !== id))
      setOpenId((cur) => (cur === id ? null : cur))
    } catch (e) {
      setHistoryError(errorText(e, '删除失败，请稍后再试。'))
    }
  }

  const clearAll = async () => {
    try {
      await aiApi.clearHistory()
      setHistory([])
      setOpenId(null)
    } catch (e) {
      setHistoryError(errorText(e, '清空失败，请稍后再试。'))
    } finally {
      setConfirmClear(false)
    }
  }

  const openCitation = (c: AskCitation) => {
    const journal = journals.find((j) =>
      j.chapters.some((ch) => ch.entries.some((entry) => entry.id === c.entryId)),
    )
    if (!journal) return
    onClose()
    navigate(`/journal/${journal.id}/entry/${c.entryId}`)
  }

  const goLogin = () => {
    logout()
    onClose()
    navigate('/login', { replace: true })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="问书架"
      subtitle="— Ask the Shelf —"
      widthClass="max-w-[620px]"
    >
      {!loggedIn ? (
        <div className="pb-1">
          <div className="rounded-book border border-margin-line bg-[rgba(154,123,58,0.08)] px-4 py-3 font-cn text-[13px] leading-relaxed text-ink-soft">
            {isGuest
              ? '访客模式的日记只保存在本机，问书架需要登录后检索你自己的云端书架。'
              : '登录后即可向书架提问，回答会附上引用到的日记出处。'}
          </div>
          <div className="mt-6 flex justify-end gap-2.5">
            <button type="button" onClick={onClose} className="btn-ghost">
              先逛逛
            </button>
            <button type="button" onClick={goLogin} className="btn-ink">
              {isGuest ? '退出访客并登录' : '去登录'}
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-3 flex items-start justify-between gap-3">
            <p className="font-cn text-[13px] leading-relaxed text-ink-soft">
              问一问自己的书架：先检索相关日记片段，再依据片段作答，并标出出处。
            </p>
            <button
              type="button"
              onClick={() => {
                setView(view === 'ask' ? 'history' : 'ask')
                setConfirmClear(false)
              }}
              className="btn-ghost shrink-0 !px-3 !py-1.5 font-cn text-[12px] not-italic"
            >
              {view === 'ask'
                ? '历史记录' + (history.length ? ' · ' + history.length : '')
                : '← 返回提问'}
            </button>
          </div>

          {view === 'history' ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="modal-label mb-0">
                  <span className="mr-1.5 text-gold">§</span> 往日问答
                </div>
                {history.length > 0 && !confirmClear && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="font-cn text-[12px] text-ink-faded underline-offset-2 transition-colors hover:text-accent hover:underline"
                  >
                    清空
                  </button>
                )}
                {confirmClear && (
                  <span className="flex items-center gap-2">
                    <span className="font-cn text-[12px] text-accent">清空全部记录？</span>
                    <button
                      type="button"
                      onClick={() => void clearAll()}
                      className="font-cn text-[12px] text-accent underline underline-offset-2 hover:opacity-80"
                    >
                      确定
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="font-cn text-[12px] text-ink-faded underline-offset-2 hover:text-ink"
                    >
                      取消
                    </button>
                  </span>
                )}
              </div>

              {historyLoading && (
                <div className="mt-3 rounded-book border border-margin-line bg-[rgba(255,251,240,0.55)] px-4 py-3 font-cn text-[13px] text-ink-soft">
                  <span className="mr-2 animate-pulse text-gold">❦</span>
                  正在翻检往日问答……
                </div>
              )}

              {historyError && (
                <div className="mt-3 border-l-[3px] border-accent bg-[rgba(138,47,31,0.08)] px-3.5 py-2.5 font-cn text-[13px] leading-relaxed text-accent">
                  {historyError}
                </div>
              )}

              {!historyLoading && !historyError && history.length === 0 && (
                <p className="mt-4 font-serif text-[13px] italic text-ink-faded">
                  还没有问答记录，问一次就会留在这里。
                </p>
              )}

              <div className="mt-2 flex flex-col gap-2">
                {history.map((item) => {
                  const expanded = openId === item.id
                  return (
                    <div
                      key={item.id}
                      className="rounded-book border border-margin-line bg-[rgba(255,251,240,0.55)]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(expanded ? null : item.id)}
                        className="flex w-full items-start justify-between gap-3 px-3 py-2.5 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-cn text-[13px] font-semibold leading-snug text-ink">
                            {item.question}
                          </span>
                          {/* 摘要截断成一行：line-clamp 需要 -webkit-box 显示，不能再叠 block */}
                          {!expanded && (
                            <span className="mt-0.5 line-clamp-1 font-cn text-[12px] leading-relaxed text-ink-soft">
                              {snippet(item.answer)}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 font-latin text-[11px] italic text-ink-faded">
                          {formatWhen(item.createdAt)}
                        </span>
                      </button>

                      {expanded && (
                        <div className="border-t border-margin-line px-3 pb-3 pt-2.5">
                          <AnswerBlock
                            answer={item.answer}
                            mode={item.mode}
                            citations={item.citations}
                            onCitation={openCitation}
                          />
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => void ask(item.question)}
                              className="btn-ghost !px-3 !py-1.5 font-cn text-[12px] not-italic"
                            >
                              再问一次
                            </button>
                            <button
                              type="button"
                              onClick={() => void removeOne(item.id)}
                              className="btn-ghost !px-3 !py-1.5 font-cn text-[12px] not-italic hover:border-accent hover:text-accent"
                            >
                              删除
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="relative">
                <textarea
                  ref={inputRef}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={onKeyDown}
                  rows={2}
                  maxLength={500}
                  placeholder="例如：我之前记过 Prisma 怎么连接数据库吗？"
                  autoFocus
                  className="modal-input resize-none pr-16 leading-relaxed"
                />
                <span className="pointer-events-none absolute bottom-2.5 right-1 font-latin text-[10px] italic text-ink-faded">
                  {question.length}/500
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="font-latin text-[11px] italic text-ink-faded">
                  Enter 发送 · Shift + Enter 换行
                </span>
                <button
                  type="button"
                  onClick={() => void ask()}
                  disabled={loading}
                  className="btn-ink !px-5 !py-2 text-[13px] disabled:cursor-wait disabled:opacity-70"
                >
                  {loading ? '翻检中…' : '问一问'}
                </button>
              </div>

              {error && (
                <div className="mt-4 border-l-[3px] border-accent bg-[rgba(138,47,31,0.08)] px-3.5 py-2.5 font-cn text-[13px] leading-relaxed text-accent">
                  {error}
                </div>
              )}

              {loading && (
                <div className="mt-5 rounded-book border border-margin-line bg-[rgba(255,251,240,0.55)] px-4 py-3">
                  <div className="flex items-center gap-2 font-cn text-[13px] text-ink-soft">
                    <span className="animate-pulse text-gold">❦</span>
                    正在翻检书架并组织回答……
                  </div>
                </div>
              )}

              {!loading && !answer && !error && citations.length === 0 && (
                <div className="mt-5">
                  <div className="modal-label mb-2">
                    <span className="mr-1.5 text-gold">✦</span> 可以这样问
                  </div>
                  <div className="flex flex-col gap-2">
                    {EXAMPLES.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void ask(q)}
                        className="rounded-book border border-margin-line bg-[rgba(255,251,240,0.55)] px-3 py-2 text-left font-cn text-[13px] text-ink-soft transition-colors hover:border-gold hover:bg-[rgba(154,123,58,0.1)] hover:text-ink"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!loading && answer && (
                <div className="mt-5">
                  <AnswerBlock
                    answer={answer}
                    mode={mode}
                    citations={citations}
                    onCitation={openCitation}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  )
}
