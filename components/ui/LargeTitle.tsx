'use client'

import { Plus } from 'tabler-icons-react'

interface Props {
  title: string
  subtitle?: string
  onAdd?: () => void
  addLabel?: string
}

export default function LargeTitle({ title, subtitle, onAdd, addLabel = 'הוספה' }: Props) {
  return (
    <header className="px-4 pt-2" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
      <div className="flex items-center justify-between h-11">
        <span />
        {onAdd && (
          <button onClick={onAdd} aria-label={addLabel}
            className="w-9 h-9 rounded-full grid place-items-center active:opacity-60"
            style={{ background: 'var(--bg-card)', color: 'var(--accent)' }}>
            <Plus size={21} strokeWidth={2.6} />
          </button>
        )}
      </div>
      <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.4, lineHeight: 1.15 }}>{title}</h1>
      {subtitle && <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginTop: 2 }}>{subtitle}</p>}
    </header>
  )
}
