'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import type { Event, EventType, PaymentStatus } from '@/lib/types'
import BottomSheet from '@/components/ui/BottomSheet'
import LargeTitle from '@/components/ui/LargeTitle'
import { ChevronRight, ChevronLeft, Phone, BrandWhatsapp, MapPin, Share } from 'tabler-icons-react'

const MONTHS_HE = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר']
const DAYS_HE   = ['א','ב','ג','ד','ה','ו','ש']
const DAY_NAMES = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת']

const EVENT_COLORS: Record<EventType, string> = {
  gig: '#e5484d', release: '#0a84ff', studio: '#30b158', meeting: '#5856d6', other: '#f29a0a',
}
const EVENT_LABELS: Record<EventType, string> = {
  gig: 'הופעה', release: 'ריליס', studio: 'אולפן', meeting: 'פגישה', other: 'אחר',
}
const PAY: Record<PaymentStatus, { label: string; bg: string; fg: string }> = {
  closing: { label: 'בסגירה',  bg: 'var(--status-closing-bg)', fg: 'var(--status-closing-text)' },
  unpaid:  { label: 'לא שולם', bg: 'var(--status-unpaid-bg)',  fg: 'var(--status-unpaid-text)' },
  advance: { label: 'מקדמה',   bg: 'var(--status-advance-bg)', fg: 'var(--status-advance-text)' },
  done:    { label: 'שולם',    bg: 'var(--status-paid-bg)',    fg: 'var(--status-paid-text)' },
}

const EMPTY_FORM = {
  type: 'gig' as EventType,
  title: '', date: '', end_date: '', start_time: '', end_time: '',
  price: '', advance_paid: '',
  advance_received: false,
  contact_name: '', contact_phone: '', lineup: '', equipment: '',
  payment_status: 'closing' as PaymentStatus,
  location: '', rating: 5, notes: '',
  attendees: '', meeting_topic: '', meeting_goals: '',
}

interface UserInfo { id: string; email: string; name: string }

const pad = (n: number) => String(n).padStart(2, '0')
const toStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const todayStr = () => toStr(new Date())
const fmtLong = (d: string) => {
  const dt = new Date(d + 'T00:00:00')
  return `יום ${DAY_NAMES[dt.getDay()]}, ${dt.getDate()} ב${MONTHS_HE[dt.getMonth()]}`
}
const fmtShort = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`
const timeRange = (e: Event) =>
  e.start_time ? `${e.start_time.slice(0, 5)}${e.end_time ? '–' + e.end_time.slice(0, 5) : ''}` : ''
const ils = (n?: number) => (n ? '₪' + n.toLocaleString('he-IL') : '—')
const daysUntil = (d: string) =>
  Math.round((new Date(d + 'T00:00:00').getTime() - new Date(todayStr() + 'T00:00:00').getTime()) / 86400000)
const waLink = (phone: string) => {
  let p = phone.replace(/[^\d+]/g, '')
  if (p.startsWith('0')) p = '972' + p.slice(1)
  return 'https://wa.me/' + p.replace('+', '')
}

export default function CalendarPage() {
  const [year, setYear]   = useState(() => new Date().getFullYear())
  const [month, setMonth] = useState(() => new Date().getMonth())
  const [sel, setSel]     = useState<string>(todayStr())
  const [events, setEvents]   = useState<Event[]>([])
  const [nextGig, setNextGig] = useState<Event | null>(null)
  const [selected, setSelected] = useState<Event | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)
  const [users, setUsers] = useState<UserInfo[]>([])

  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(setUsers).catch(() => {})
  }, [])

  const load = useCallback(() => {
    const sb = createClient()
    const start = `${year}-${pad(month + 1)}-01`
    const end   = `${year}-${pad(month + 1)}-${pad(new Date(year, month + 1, 0).getDate())}`
    sb.from('events').select('*')
      .lte('date', end)
      .or(`date.gte.${start},end_date.gte.${start}`)
      .order('date').order('start_time')
      .then(({ data, error }) => { if (!error) setEvents((data ?? []) as Event[]) })
    sb.from('events').select('*').eq('type', 'gig').gte('date', todayStr())
      .order('date').order('start_time').limit(1)
      .then(({ data }) => setNextGig(((data ?? [])[0] as Event) ?? null))
  }, [year, month])

  useEffect(() => { load() }, [load])

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1)
    setYear(d.getFullYear()); setMonth(d.getMonth())
    const t = new Date()
    setSel(d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() ? todayStr() : toStr(d))
  }
  const goToDate = (dateStr: string) => {
    const [y, m] = dateStr.split('-').map(Number)
    setYear(y); setMonth(m - 1); setSel(dateStr)
  }

  const firstDay    = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const dayStr = (day: number) => `${year}-${pad(month + 1)}-${pad(day)}`
  const eventsOn = (d: string) => events.filter(e => e.date <= d && (e.end_date ?? e.date) >= d)

  const selEvents = eventsOn(sel)
  const upcoming  = events.filter(e => e.date > sel)

  const openAdd = (date?: string) => {
    setSelected(null)
    setForm({ ...EMPTY_FORM, date: date ?? sel })
    setEditingId(null)
    setShowForm(true)
  }

  const openEdit = (ev: Event) => {
    setSelected(null)
    setForm({
      type: ev.type as EventType,
      title: ev.title,
      date: ev.date,
      end_date: ev.end_date ?? '',
      start_time: ev.start_time ?? '',
      end_time: ev.end_time ?? '',
      price: ev.price != null ? String(ev.price) : '',
      advance_paid: ev.advance_paid != null ? String(ev.advance_paid) : '',
      advance_received: ev.advance_received ?? false,
      contact_name: ev.contact_name ?? '',
      contact_phone: ev.contact_phone ?? '',
      lineup: ev.lineup ?? '',
      equipment: ev.equipment ?? '',
      payment_status: (ev.payment_status ?? 'closing') as PaymentStatus,
      location: ev.location ?? '',
      rating: ev.rating ?? 5,
      notes: ev.notes ?? '',
      attendees: ev.attendees ?? '',
      meeting_topic: ev.meeting_topic ?? '',
      meeting_goals: ev.meeting_goals ?? '',
    })
    setEditingId(ev.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const sb = createClient()
    const { data: { user } } = await sb.auth.getUser()

    const payload: Partial<Event> = {
      type: form.type,
      title: form.title,
      date: form.date,
      end_date: form.end_date && form.end_date > form.date ? form.end_date : undefined,
      start_time: form.start_time || undefined,
      end_time: form.end_time || undefined,
      notes: form.notes || undefined,
    }
    if (!editingId) payload.created_by = user?.id

    if (form.type === 'gig') Object.assign(payload, {
      price: form.price ? Number(form.price) : 0,
      advance_paid: form.advance_paid ? Number(form.advance_paid) : 0,
      advance_received: form.advance_received,
      contact_name: form.contact_name || undefined,
      contact_phone: form.contact_phone || undefined,
      lineup: form.lineup || undefined,
      equipment: form.equipment || undefined,
      payment_status: form.payment_status,
      location: form.location || undefined,
      rating: form.rating,
    })
    if (form.type === 'meeting') Object.assign(payload, {
      attendees: form.attendees || undefined,
      meeting_topic: form.meeting_topic || undefined,
      meeting_goals: form.meeting_goals || undefined,
    })

    if (editingId) {
      await sb.from('events').update(payload).eq('id', editingId)
    } else {
      await sb.from('events').insert(payload)
      if (form.type === 'gig' && form.contact_name.trim()) {
        const { data: existing } = await sb.from('contacts').select('id')
          .ilike('name', form.contact_name.trim()).limit(1)
        if (!existing?.length) {
          await sb.from('contacts').insert({
            name: form.contact_name.trim(),
            phone: form.contact_phone || undefined,
            role: 'מפיק אירועים',
            category: 'אחר',
            created_by: user?.id,
          })
        }
      }
    }

    setSaving(false)
    setShowForm(false)
    setEditingId(null)
    setForm({ ...EMPTY_FORM })
    if (form.date) goToDate(form.date)
    load()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('למחוק את האירוע? אי אפשר לשחזר.')) return
    await createClient().from('events').delete().eq('id', id)
    setSelected(null)
    load()
  }

  const share = async (ev: Event) => {
    const text = [ev.title, fmtLong(ev.date), timeRange(ev), ev.location].filter(Boolean).join('\n')
    if (navigator.share) { try { await navigator.share({ title: ev.title, text }) } catch {} }
    else { await navigator.clipboard?.writeText(text); alert('הפרטים הועתקו') }
  }

  const getUserName = (id?: string) => (id ? users.find(u => u.id === id)?.name ?? null : null)
  const set = (k: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const today = todayStr()

  return (
    <div>
      <LargeTitle title="יומן" onAdd={() => openAdd()} addLabel="אירוע חדש" />

      {/* Next gig */}
      {nextGig && (
        <button onClick={() => setSelected(nextGig)} className="block text-right relative overflow-hidden mx-4 mt-3"
          style={{ width: 'calc(100% - 32px)', borderRadius: 22, padding: '18px 18px 16px', background: '#1c1c1e', color: '#fff' }}>
          <span aria-hidden style={{ position: 'absolute', left: -40, bottom: -70, width: 220, height: 220, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(229,72,77,.55), transparent 70%)' }} />
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,.65)' }}>ההופעה הבאה</div>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1, lineHeight: 1.05, margin: '4px 0 2px' }}>
            {(() => { const n = daysUntil(nextGig.date); return n === 0 ? 'היום' : n === 1 ? 'מחר' : <>בעוד {n} <small style={{ fontSize: 20, fontWeight: 600 }}>ימים</small></> })()}
          </div>
          <div className="truncate" style={{ fontSize: 17, fontWeight: 600 }}>{nextGig.title}</div>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,.7)', marginTop: 2 }}>
            {[nextGig.location, fmtShort(nextGig.date)].filter(Boolean).join(' · ')}
            {timeRange(nextGig) && <> · <bdi dir="ltr" className="nw">{timeRange(nextGig)}</bdi></>}
          </div>
          {(nextGig.price || nextGig.payment_status) ? (
            <div className="flex gap-2 mt-3.5 relative">
              {nextGig.price ? <Chip>{ils(nextGig.price)}</Chip> : null}
              {nextGig.payment_status && <Chip>{PAY[nextGig.payment_status].label}</Chip>}
            </div>
          ) : null}
        </button>
      )}

      {/* Month */}
      <div className="mx-4 mt-4" style={{ background: 'var(--bg-card)', borderRadius: 22, padding: '12px 10px 10px' }}>
        <div className="flex items-center justify-between px-1.5 pb-2">
          <b style={{ fontSize: 17 }}>{MONTHS_HE[month]} {year}</b>
          <div className="flex items-center gap-1" style={{ color: 'var(--accent)' }}>
            <button onClick={() => goToDate(today)} className="px-2 py-1 text-[15px]">היום</button>
            <button onClick={() => shiftMonth(-1)} aria-label="חודש קודם" className="w-9 h-9 grid place-items-center"><ChevronRight size={22} /></button>
            <button onClick={() => shiftMonth(1)} aria-label="חודש הבא" className="w-9 h-9 grid place-items-center"><ChevronLeft size={22} /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 text-center">
          {DAYS_HE.map(d => <span key={d} style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, paddingBottom: 4 }}>{d}</span>)}
        </div>
        <div className="grid text-center" style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', rowGap: 2 }}>
          {Array.from({ length: firstDay }, (_, i) => <span key={'e' + i} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = dayStr(i + 1)
            const evs = eventsOn(d)
            const isSel = d === sel, isToday = d === today
            return (
              <button key={d} onClick={() => setSel(d)} aria-label={fmtLong(d)} aria-pressed={isSel}
                className="flex flex-col items-center justify-start gap-[2px] min-w-0"
                style={{ minHeight: 66, padding: '2px 1px 4px', borderTop: '0.5px solid var(--sep)' }}>
                <span className="grid place-items-center rounded-full shrink-0" style={{
                  width: 28, height: 28, fontSize: 16,
                  background: isSel ? 'var(--accent)' : 'transparent',
                  color: isSel ? '#fff' : isToday ? 'var(--accent)' : 'inherit',
                  fontWeight: isSel || isToday ? 700 : 400,
                }}>{i + 1}</span>
                {evs.slice(0, 2).map(e => (
                  <span key={e.id} dir="auto" className="block w-full overflow-hidden whitespace-nowrap"
                    onClick={ev => { ev.stopPropagation(); setSel(d); setSelected(e) }}
                    style={{ fontSize: 10, lineHeight: '14px', fontWeight: 600, color: '#fff', borderRadius: 4, padding: '0 3px',
                      background: EVENT_COLORS[e.type as EventType] }}>{e.title}</span>
                ))}
                {evs.length > 2 && <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>+{evs.length - 2}</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* Selected day */}
      <div className="ios-section">{sel === today ? 'היום · ' : ''}{fmtLong(sel)}</div>
      <div className="ios-group mx-4">
        {selEvents.length
          ? selEvents.map(ev => <EventRow key={ev.id} ev={ev} onClick={() => setSelected(ev)} />)
          : <button onClick={() => openAdd(sel)} className="ios-row" style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
              אין כלום ביום הזה. <span style={{ color: 'var(--accent)' }}>הוספת אירוע</span>
            </button>}
      </div>

      {upcoming.length > 0 && (
        <>
          <div className="ios-section">בהמשך החודש</div>
          <div className="ios-group mx-4">
            {upcoming.map(ev => <EventRow key={ev.id} ev={ev} withDate onClick={() => setSelected(ev)} />)}
          </div>
        </>
      )}

      {/* Event detail */}
      {selected && (
        <BottomSheet grouped onClose={() => setSelected(null)} title={EVENT_LABELS[selected.type as EventType]}
          action={{ label: 'עריכה', onClick: () => openEdit(selected) }}>
          <div className="text-center px-4 pt-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[13px] font-semibold"
              style={{ color: EVENT_COLORS[selected.type as EventType], background: EVENT_COLORS[selected.type as EventType] + '1a' }}>
              ● {EVENT_LABELS[selected.type as EventType]}
            </span>
            <h2 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.3, margin: '10px 0 2px' }}>{selected.title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
              {selected.end_date && selected.end_date !== selected.date
                ? `${fmtShort(selected.date)} – ${fmtShort(selected.end_date)}`
                : fmtLong(selected.date)}
              {timeRange(selected) && <> · <bdi dir="ltr" className="nw">{timeRange(selected)}</bdi></>}
            </p>
            {selected.location && <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>{selected.location}</p>}
          </div>

          <div className="grid grid-cols-4 gap-2.5 m-4">
            <Action label="שיחה" icon={Phone} href={selected.contact_phone ? `tel:${selected.contact_phone}` : undefined} />
            <Action label="וואטסאפ" icon={BrandWhatsapp} href={selected.contact_phone ? waLink(selected.contact_phone) : undefined} />
            <Action label="ניווט" icon={MapPin} href={selected.location ? `https://maps.google.com/?q=${encodeURIComponent(selected.location)}` : undefined} />
            <Action label="שיתוף" icon={Share} onClick={() => share(selected)} />
          </div>

          {selected.type === 'gig' && (
            <>
              <div className="ios-section">תשלום</div>
              <div className="ios-group mx-4">
                <div className="ios-row">
                  <div className="flex-1"><div className="ios-t" style={{ fontWeight: 600 }}>{ils(selected.price)}</div><div className="ios-s">סכום ההופעה</div></div>
                  {selected.payment_status && <Pill s={selected.payment_status} />}
                </div>
                <KV k="מקדמה" v={selected.advance_paid ? `${ils(selected.advance_paid)}${selected.advance_received ? ' · התקבלה' : ' · עוד לא התקבלה'}` : '—'} />
                <KV k="יתרה" v={selected.price ? ils((selected.price ?? 0) - (selected.advance_paid ?? 0)) : '—'} />
              </div>
              {(selected.contact_name || selected.lineup || selected.equipment) && (
                <>
                  <div className="ios-section">פרטים</div>
                  <div className="ios-group mx-4">
                    {selected.contact_name && <KV k="איש קשר" v={selected.contact_name + (selected.contact_phone ? ` · ${selected.contact_phone}` : '')} />}
                    {selected.lineup && <KV k="ליינאפ" v={selected.lineup} />}
                    {selected.equipment && <KV k="ציוד במקום" v={selected.equipment} />}
                  </div>
                </>
              )}
            </>
          )}
          {selected.type === 'meeting' && (selected.attendees || selected.meeting_topic || selected.meeting_goals) && (
            <>
              <div className="ios-section">פגישה</div>
              <div className="ios-group mx-4">
                {selected.attendees && <KV k="משתתפים" v={selected.attendees} />}
                {selected.meeting_topic && <KV k="נושא" v={selected.meeting_topic} />}
                {selected.meeting_goals && <KV k="סיכום / יעדים" v={selected.meeting_goals} />}
              </div>
            </>
          )}
          {selected.notes && (
            <>
              <div className="ios-section">הערות</div>
              <div className="ios-group mx-4"><div className="ios-row" style={{ whiteSpace: 'pre-wrap', fontSize: 16 }}>{selected.notes}</div></div>
            </>
          )}
          {getUserName(selected.created_by) && (
            <p className="text-center mt-4" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>נוסף על ידי {getUserName(selected.created_by)}</p>
          )}
          <div className="ios-group mx-4 mt-6">
            <button onClick={() => handleDelete(selected.id)} className="ios-row justify-center" style={{ color: 'var(--accent)' }}>מחיקת האירוע</button>
          </div>
        </BottomSheet>
      )}

      {/* Add / Edit */}
      {showForm && (
        <BottomSheet grouped closeLabel="ביטול" onClose={() => { setShowForm(false); setEditingId(null) }}
          title={editingId ? 'עריכת אירוע' : 'אירוע חדש'}
          action={{ label: saving ? 'שומר…' : editingId ? 'שמירה' : 'הוספה', bold: true, onClick: handleSave, disabled: saving || !form.title || !form.date }}>
          <div className="ios-seg mx-4 mt-2">
            {(Object.entries(EVENT_LABELS) as [EventType, string][]).map(([t, l]) => (
              <button key={t} data-on={form.type === t} onClick={() => setForm(f => ({ ...f, type: t }))}>{l}</button>
            ))}
          </div>

          <div className="ios-section">פרטים</div>
          <div className="ios-group mx-4">
            <label className="ios-field full"><input value={form.title} onChange={set('title')} placeholder="שם האירוע או המקום" /></label>
            {form.type === 'gig' && <label className="ios-field full"><input value={form.location} onChange={set('location')} placeholder="עיר / כתובת" /></label>}
          </div>

          <div className="ios-section">מתי</div>
          <div className="ios-group mx-4">
            <label className="ios-field">תאריך<input type="date" value={form.date} onChange={set('date')} dir="ltr" /></label>
            <label className="ios-field">עד תאריך<input type="date" value={form.end_date} min={form.date} onChange={set('end_date')} dir="ltr" /></label>
            <label className="ios-field">התחלה<input type="time" value={form.start_time} onChange={set('start_time')} dir="ltr" /></label>
            <label className="ios-field">סיום<input type="time" value={form.end_time} onChange={set('end_time')} dir="ltr" /></label>
          </div>

          {form.type === 'gig' && (
            <>
              <div className="ios-section">תשלום</div>
              <div className="ios-group mx-4">
                <label className="ios-field">סכום (₪)<input type="number" inputMode="numeric" value={form.price} onChange={set('price')} placeholder="0" dir="ltr" /></label>
                <label className="ios-field">מקדמה (₪)<input type="number" inputMode="numeric" value={form.advance_paid} onChange={set('advance_paid')} placeholder="0" dir="ltr" /></label>
                <div className="ios-field">המקדמה התקבלה<Toggle on={form.advance_received} onClick={() => setForm(f => ({ ...f, advance_received: !f.advance_received }))} /></div>
                <label className="ios-field">סטטוס
                  <select value={form.payment_status} onChange={set('payment_status')}>
                    {(Object.keys(PAY) as PaymentStatus[]).map(s => <option key={s} value={s}>{PAY[s].label}</option>)}
                  </select>
                </label>
              </div>

              <div className="ios-section">איש קשר</div>
              <div className="ios-group mx-4">
                <label className="ios-field full"><input value={form.contact_name} onChange={set('contact_name')} placeholder="שם" /></label>
                <label className="ios-field full"><input value={form.contact_phone} onChange={set('contact_phone')} placeholder="טלפון" inputMode="tel" /></label>
              </div>

              <div className="ios-section">הופעה</div>
              <div className="ios-group mx-4">
                <label className="ios-field full"><input value={form.lineup} onChange={set('lineup')} placeholder="ליינאפ (DJ-ים נוספים)" /></label>
                <label className="ios-field full"><input value={form.equipment} onChange={set('equipment')} placeholder="ציוד במקום" /></label>
              </div>
            </>
          )}

          {form.type === 'meeting' && (
            <>
              <div className="ios-section">פגישה</div>
              <div className="ios-group mx-4">
                <label className="ios-field full"><input value={form.attendees} onChange={set('attendees')} placeholder="משתתפים" /></label>
                <label className="ios-field full"><input value={form.meeting_topic} onChange={set('meeting_topic')} placeholder="נושא" /></label>
                <label className="ios-field full"><textarea rows={3} value={form.meeting_goals} onChange={set('meeting_goals')} placeholder="סיכום / יעדים" /></label>
              </div>
            </>
          )}

          <div className="ios-section">הערות</div>
          <div className="ios-group mx-4">
            <label className="ios-field full"><textarea rows={3} value={form.notes} onChange={set('notes')} placeholder="הערות" /></label>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}

function EventRow({ ev, withDate, onClick }: { ev: Event; withDate?: boolean; onClick: () => void }) {
  const t = timeRange(ev)
  return (
    <button onClick={onClick} className="ios-row">
      <span className="self-stretch shrink-0" style={{ width: 4, borderRadius: 2, background: EVENT_COLORS[ev.type as EventType] }} />
      <div className="flex-1 min-w-0">
        <div className="ios-t">{ev.title}</div>
        <div className="ios-s truncate">
          {withDate && `${fmtShort(ev.date)} · `}
          {t ? <bdi dir="ltr" className="nw">{t}</bdi> : EVENT_LABELS[ev.type as EventType]}
          {ev.location ? ` · ${ev.location}` : ''}
        </div>
      </div>
      {ev.type === 'gig' && ev.payment_status && <Pill s={ev.payment_status} />}
      <ChevronLeft size={18} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
    </button>
  )
}

function Pill({ s }: { s: PaymentStatus }) {
  const p = PAY[s]
  return <span className="shrink-0" style={{ fontSize: 12, fontWeight: 600, padding: '3px 8px', borderRadius: 99, background: p.bg, color: p.fg }}>{p.label}</span>
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span style={{ fontSize: 13, fontWeight: 600, padding: '7px 12px', borderRadius: 99, background: 'rgba(255,255,255,.14)' }}>{children}</span>
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="ios-row">
      <div className="flex-1 min-w-0">
        <div className="ios-s" style={{ margin: 0 }}>{k}</div>
        <div style={{ fontSize: 16, whiteSpace: 'pre-wrap' }}>{v}</div>
      </div>
    </div>
  )
}

function Action({ label, icon: Icon, href, onClick }: { label: string; icon: React.ElementType; href?: string; onClick?: () => void }) {
  const style: React.CSSProperties = {
    background: 'var(--bg-card)', borderRadius: 12, padding: '10px 0 8px', display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 4, color: 'var(--accent)', fontSize: 12, fontWeight: 500,
    opacity: href || onClick ? 1 : 0.35, pointerEvents: href || onClick ? 'auto' : 'none',
  }
  const inner = <><Icon size={22} />{label}</>
  if (href) return <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" style={style}>{inner}</a>
  return <button onClick={onClick} style={style} aria-disabled={!onClick}>{inner}</button>
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onClick}
      style={{ width: 51, height: 31, borderRadius: 99, background: on ? 'var(--green)' : 'var(--fill)', position: 'relative', transition: 'background .2s', flexShrink: 0 }}>
      <span style={{ position: 'absolute', top: 2, left: on ? 2 : 22, width: 27, height: 27, borderRadius: '50%', background: '#fff',
        boxShadow: '0 2px 4px rgba(0,0,0,.2)', transition: 'left .2s' }} />
    </button>
  )
}
