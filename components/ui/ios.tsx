'use client'

// Small shared iOS-style building blocks used across pages.

export function Chips<T extends string>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4" style={{ scrollbarWidth: 'none' }}>
      {items.map(i => {
        const on = i.value === value
        return (
          <button key={i.value} onClick={() => onChange(i.value)} aria-pressed={on}
            className="shrink-0 whitespace-nowrap"
            style={{ padding: '7px 14px', borderRadius: 99, fontSize: 14, fontWeight: 500,
              background: on ? '#1c1c1e' : 'var(--fill)', color: on ? '#fff' : 'inherit' }}>
            {i.label}
          </button>
        )
      })}
    </div>
  )
}

export function Seg<T extends string>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="ios-seg">
      {items.map(i => <button key={i.value} data-on={i.value === value} onClick={() => onChange(i.value)}>{i.label}</button>)}
    </div>
  )
}

export function Check({ on, onClick, label }: { on: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={e => { e.stopPropagation(); onClick() }} role="checkbox" aria-checked={on} aria-label={label ?? 'סימון'}
      className="grid place-items-center shrink-0"
      style={{ width: 24, height: 24, borderRadius: '50%', border: on ? 0 : '1.5px solid var(--text-muted)',
        background: on ? 'var(--accent)' : 'transparent', color: '#fff', fontSize: 13, fontWeight: 700 }}>
      {on ? '✓' : ''}
    </button>
  )
}

export function Header({ title, onAdd, addLabel = 'הוספה', back }: { title: string; onAdd?: () => void; addLabel?: string; back?: { href: string; label: string } }) {
  return (
    <div>
      <div className="flex items-center justify-between h-11 -mt-11">
        {back ? <a href={back.href} style={{ color: 'var(--accent)', fontSize: 17 }}>‹ {back.label}</a> : <span />}
        {onAdd && (
          <button onClick={onAdd} aria-label={addLabel} className="w-9 h-9 rounded-full grid place-items-center"
            style={{ background: 'var(--bg-card)', color: 'var(--accent)', fontSize: 24, lineHeight: 1 }}>+</button>
        )}
      </div>
      <h1 className="ios-large mb-3">{title}</h1>
    </div>
  )
}

export const iosInput: React.CSSProperties = { border: 0, outline: 0, background: 'none', font: 'inherit', fontSize: 17, width: '100%' }
