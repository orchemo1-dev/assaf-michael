'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import type { Event, PaymentStatus } from '@/lib/types'
import { Seg } from '@/components/ui/ios'
import { ChevronDown, Phone, BrandWhatsapp } from 'tabler-icons-react'
import MorningBox, { syncMorning, type MEvent } from '@/components/MorningBox'

const today = new Date().toISOString().slice(0, 10)

const ST: Record<PaymentStatus, { label: string; bar: string; bg: string; fg: string; urgency: number; title: string }> = {
  unpaid: { label: 'לא שולם', bar: 'var(--accent)', bg: 'var(--status-unpaid-bg)', fg: 'var(--status-unpaid-text)', urgency: 3, title: 'לא שולם' },
  advance: { label: 'מקדמה', bar: 'var(--orange)', bg: 'var(--status-advance-bg)', fg: 'var(--status-advance-text)', urgency: 2, title: 'שולמה מקדמה' },
  closing: { label: 'בסגירה', bar: 'var(--indigo)', bg: 'var(--status-closing-bg)', fg: 'var(--status-closing-text)', urgency: 1, title: 'בסגירה' },
  done: { label: 'שולם', bar: 'var(--green)', bg: 'var(--status-paid-bg)', fg: 'var(--status-paid-text)', urgency: 0, title: 'שולם' },
}
const ils = (n: number) => '₪' + Math.round(n || 0).toLocaleString('he-IL')
const fmt = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`
const waLink = (phone: string) => { let p = phone.replace(/[^\d+]/g, ''); if (p.startsWith('0')) p = '972' + p.slice(1); return 'https://wa.me/' + p.replace('+', '') }

export default function ShowsPage() {
  const [gigs, setGigs] = useState<MEvent[]>([])
  const [tab, setTab] = useState<'upcoming' | 'history'>('upcoming')
  const [open, setOpen] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data } = await createClient().from('events').select('*').eq('type', 'gig').order('date', { ascending: false })
    const list = (data ?? []) as MEvent[]
    setGigs(list)
    return list
  }, [])

  useEffect(() => {
    load().then(list => syncMorning(list)).then(changed => { if (changed) load() })
  }, [load])

  const balance = (g: Event) => g.payment_status === 'done' ? 0 : Math.max(0, (g.price ?? 0) - (g.advance_received || g.payment_status === 'advance' ? (g.advance_paid ?? 0) : 0))
  const upcoming = gigs.filter(g => g.date >= today)
  const history = gigs.filter(g => g.date < today)
  const toCollect = upcoming.reduce((s, g) => s + balance(g), 0)
  const count = (s: PaymentStatus) => upcoming.filter(g => g.payment_status === s).length
  const needs = upcoming.filter(g => g.payment_status && g.payment_status !== 'done')
    .sort((a, b) => (ST[b.payment_status!].urgency - ST[a.payment_status!].urgency) || a.date.localeCompare(b.date))
  const settled = upcoming.filter(g => !g.payment_status || g.payment_status === 'done').sort((a, b) => a.date.localeCompare(b.date))
  const years = [...new Set(history.map(g => g.date.slice(0, 4)))].sort((a, b) => b.localeCompare(a))

  const Row = ({ g }: { g: MEvent }) => {
    const st = g.payment_status ? ST[g.payment_status] : null
    const isOpen = open === g.id
    const bal = balance(g)
    return (
      <div>
        <button className="ios-row" onClick={() => setOpen(isOpen ? null : g.id)} aria-expanded={isOpen}>
          <span className="self-stretch shrink-0" style={{ width: 4, borderRadius: 2, background: st?.bar ?? 'var(--text-muted)' }} />
          <div className="flex-1 min-w-0">
            <div className="ios-t" dir="auto" style={{ textAlign: 'right' }}>{g.title}{g.morning_doc_id ? ' 🧾' : ''}</div>
            <div className="ios-s truncate">{fmt(g.date)}{g.location ? ` · ${g.location}` : ''}{bal > 0 && g.date >= today ? ` · נשאר לגבות ${ils(bal)}` : ''}</div>
          </div>
          {st ? <span className="shrink-0" style={{ fontSize: 12, fontWeight: 600, padding: '3px 8px', borderRadius: 99, background: st.bg, color: st.fg }}>{st.label}</span>
              : <span style={{ fontSize: 15, color: 'var(--text-secondary)' }}>{ils(g.price ?? 0)}</span>}
          <ChevronDown size={16} className="shrink-0" style={{ color: 'var(--text-muted)', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>
        {isOpen && (
          <div className="px-4 pb-3" style={{ marginInlineStart: 16 }}>
            <div style={{ background: 'var(--bg-page)', borderRadius: 12, padding: '4px 12px' }}>
              {[
                ['סכום', ils(g.price ?? 0)],
                ['מקדמה', g.advance_paid ? `${ils(g.advance_paid)}${g.advance_received ? ' · התקבלה' : ''}` : '—'],
                ['יתרה', bal > 0 ? ils(bal) : '—'],
                ['שעה', g.start_time ? g.start_time.slice(0, 5) : '—'],
                ['ליינאפ', g.lineup || '—'],
                ['איש קשר', g.contact_name || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2" style={{ fontSize: 14, borderBottom: '0.5px solid var(--sep)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{k}</span><span dir="auto">{v}</span>
                </div>
              ))}
              {g.contact_phone && (
                <div className="flex gap-2 py-2.5">
                  <a href={`tel:${g.contact_phone}`} className="flex items-center gap-1.5" style={{ padding: '6px 12px', borderRadius: 99, background: 'var(--accent-soft)', color: 'var(--accent)', fontSize: 13, fontWeight: 600 }}><Phone size={15} /> שיחה</a>
                  <a href={waLink(g.contact_phone)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5" style={{ padding: '6px 12px', borderRadius: 99, background: '#e3f6e8', color: '#1d7a3a', fontSize: 13, fontWeight: 600 }}><BrandWhatsapp size={15} /> וואטסאפ</a>
                </div>
              )}
              <MorningBox g={g} onDone={load} />
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      <h1 className="ios-large mb-3">הופעות</h1>
      <Seg items={[{ value: 'upcoming', label: `קרובות · ${upcoming.length}` }, { value: 'history', label: `היסטוריה · ${history.length}` }]} value={tab} onChange={setTab} />

      {tab === 'upcoming' && (<>
        <div className="mt-4" style={{ background: 'var(--bg-card)', borderRadius: 22, padding: 18 }}>
          <div style={{ fontSize: 15, color: 'var(--text-secondary)' }}>עוד לגבות מהופעות קרובות</div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1, margin: '2px 0 10px' }}>{ils(toCollect)}</div>
          <div className="flex gap-4 flex-wrap" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {(['unpaid', 'advance', 'closing', 'done'] as PaymentStatus[]).map(s => (
              <span key={s} className="flex items-center gap-1.5"><i style={{ width: 8, height: 8, borderRadius: '50%', background: ST[s].bar }} />{ST[s].label} <b style={{ color: 'var(--text-primary)' }}>{count(s)}</b></span>
            ))}
          </div>
        </div>
        {needs.length > 0 && (<><div className="ios-section">דורש טיפול קודם</div><div className="ios-group">{needs.map(g => <Row key={g.id} g={g} />)}</div></>)}
        {settled.length > 0 && (<><div className="ios-section">סגורות</div><div className="ios-group">{settled.map(g => <Row key={g.id} g={g} />)}</div></>)}
        {!upcoming.length && <div className="ios-group mt-5"><div className="ios-row" style={{ color: 'var(--text-secondary)', fontSize: 15 }}>אין הופעות קרובות ביומן</div></div>}
      </>)}

      {tab === 'history' && years.map(y => {
        const list = history.filter(g => g.date.startsWith(y))
        const total = list.reduce((s, g) => s + (g.price ?? 0), 0)
        return (
          <div key={y}>
            <div className="ios-section flex justify-between"><span>{y} · {list.length} הופעות</span><span>{ils(total)}</span></div>
            <div className="ios-group">{list.map(g => <Row key={g.id} g={g} />)}</div>
          </div>
        )
      })}
    </div>
  )
}
