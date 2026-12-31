import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import BookCover from './BookCover'
import type { Journal } from '@/types'

interface Props {
  journal: Journal
  /** 书卡在视口中的初始位置（点击瞬间获取） */
  startRect: DOMRect
}

/** 轻量翻书过渡浮层：跟随主题纸色，节奏干脆 */
export default function OpeningBookOverlay({ journal, startRect }: Props) {
  const [zoomed, setZoomed] = useState(false)
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    const r = requestAnimationFrame(() => setZoomed(true))
    return () => cancelAnimationFrame(r)
  }, [])

  useEffect(() => {
    if (!zoomed) return
    const t = window.setTimeout(() => setOpening(true), 60)
    return () => clearTimeout(t)
  }, [zoomed])

  const baseW = 380
  const baseH = 510
  const fitScale = Math.min(1, (window.innerWidth - 48) / baseW, (window.innerHeight - 120) / baseH)
  const targetW = baseW * fitScale
  const targetH = baseH * fitScale

  const cx = (window.innerWidth - targetW) / 2
  const cy = (window.innerHeight - targetH) / 2

  const scaleX = startRect.width / targetW
  const scaleY = startRect.height / targetH
  const dx = startRect.left - cx
  const dy = startRect.top - cy

  const zoomTransform = zoomed
    ? 'translate(0, 0) scale(1, 1)'
    : `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`

  return createPortal(
    <div
      className="fixed inset-0 z-[200]"
      style={{ perspective: '1600px', pointerEvents: 'none' }}
    >
      {/* 柔和聚焦遮罩 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(12, 10, 8, 0.48)',
          backdropFilter: 'blur(6px)',
          opacity: zoomed ? 1 : 0,
          transition: 'opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {/* 居中放大层 */}
      <div
        style={{
          position: 'absolute',
          width: targetW,
          height: targetH,
          left: cx,
          top: cy,
          transform: zoomTransform,
          transition: 'transform 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* 主题适配的纸张内页 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--surface)',
            border: '1px solid rgb(var(--margin-line-rgb) / 0.8)',
            borderRadius: '4px 10px 10px 4px',
            boxShadow: '0 24px 60px -12px rgba(0,0,0,0.35)',
            opacity: opening ? 1 : 0,
            transform: opening ? 'translateX(4px)' : 'translateX(0)',
            transition: 'opacity 0.28s ease 0.08s, transform 0.45s cubic-bezier(0.16,1,0.3,1)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 32,
              right: 28,
              top: 48,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              opacity: opening ? 0.55 : 0,
              transition: 'opacity 0.35s ease 0.18s',
            }}
          >
            <div
              style={{
                height: 14,
                width: '46%',
                background: 'rgb(var(--ink-rgb) / 0.16)',
                borderRadius: 4,
                marginBottom: 8,
              }}
            />
            {[78, 92, 85, 64, 88, 72].map((w, i) => (
              <div
                key={i}
                style={{
                  height: 8,
                  width: `${w}%`,
                  background: 'rgb(var(--ink-rgb) / 0.09)',
                  borderRadius: 4,
                }}
              />
            ))}
          </div>
        </div>

        {/* 翻开封面 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: 'left center',
            transform: opening ? 'rotateY(-150deg)' : 'rotateY(0deg)',
            transition:
              'transform 0.58s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease 0.25s',
            opacity: opening ? 0.25 : 1,
            willChange: 'transform, opacity',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <BookCover journal={journal} />
          </div>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              background: 'var(--paper-deep)',
              borderRadius: '10px 4px 4px 10px',
              boxShadow: 'inset 10px 0 20px rgba(0,0,0,0.08)',
              opacity: opening ? 1 : 0,
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}
