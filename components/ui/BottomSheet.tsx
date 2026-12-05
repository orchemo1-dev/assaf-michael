'use client'

import { useEffect, useState } from 'react'

interface Props {
  children: React.ReactNode
  onClose: () => void
  title?: string
  wide?: boolean
  /** optional action on the left side of the header (e.g. "עריכה" / "שמירה") */
  action?: { label: string; onClick: () => void; disabled?: boolean; bold?: boolean }
  closeLabel?: string
  grouped?: boolean
}

export default function BottomSheet({ children, onClose, title, action, closeLabel = 'סגירה', grouped }: Props) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const t = requestAnimationFrame(() => setShown(true))
    return () => { document.body.style.overflow = ''; cancelAnimationFrame(t) }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}
      style={{ background: shown ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0)', transition: 'background .25s' }}>
      <div
        className="w-full max-w-xl flex flex-col"
        style={{
          background: grouped ? 'var(--bg-page)' : 'var(--bg-card)',
          borderRadius: '14px 14px 0 0',
          height: 'calc(100dvh - 48px)',
          transform: shown ? 'none' : 'translateY(100%)',
          transition: 'transform .38s cubic-bezier(.32,.72,0,1)',
        }}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <div className="flex justify-center pt-1.5"><div style={{ width: 36, height: 5, borderRadius: 3, background: 'var(--text-muted)' }} /></div>
        <div className="flex items-center justify-between px-4 pt-2.5 pb-2" style={{ fontSize: 17 }}>
          <button onClick={onClose} style={{ color: 'var(--accent)' }}>{closeLabel}</button>
          <span className="font-semibold truncate px-2">{title}</span>
          {action
            ? <button onClick={action.onClick} disabled={action.disabled}
                style={{ color: 'var(--accent)', fontWeight: action.bold ? 600 : 400, opacity: action.disabled ? 0.4 : 1 }}>{action.label}</button>
            : <span style={{ width: 40 }} />}
        </div>
        <div className="overflow-y-auto flex-1" style={{ paddingBottom: 'calc(32px + env(safe-area-inset-bottom))' }}>
          <div className={grouped ? '' : 'px-4 pt-2'}>{children}</div>
        </div>
      </div>
    </div>
  )
}
