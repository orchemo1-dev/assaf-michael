'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'

// Read-only view. Trips, expenses and logistics are managed in the agency dashboard; the artist only sees them here.

type Trip = { id: string; name: string; start_date?: string; end_date?: string }
type Gig = { id: string; trip_id: string; date: string; title: string; location?: string; price?: number; currency?: string; price_original?: number; start_time?: string; end_time?: string }
type Expense = { id: string; trip_id: string; category: string; label?: string; amount: number; currency: string; amount_ils: number; artist_ids?: string[] | null }
type Logistics = {
  event_id: string; flight_in?: string; arrival_at?: string; flight_out?: string; departure_at?: string
  hotel?: string; hotel_address?: string; hotel_nights?: string; pickup?: string; venue_address?: string
  set_time?: string; local_contact?: string; notes?: string
}

const CUR: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€' }
const CAT: Record<string, { label: string; color: string; icon: string }> = {
  flight:    { label: 'טיסה',  color: 'var(--teal)',   icon: '✈︎' },
  hotel:     { label: 'מלון',  color: 'var(--indigo)', icon: '⌂' },
  transport: { label: 'הסעות', color: 'var(--orange)', icon: '⇄' },
  other:     { label: 'אחר',   color: '#8e8e93',       icon: '+' },
}
const ils = (n: number) => '₪' + Math.round(n || 0).toLocaleString('he-IL')
const money = (n: number, c?: string) => (c && c !== 'ILS' ? (CUR[c] || c) + Math.round(n || 0).toLocaleString('he-IL') : ils(n))
const d = (s?: string) => (s ? s.slice(8, 10) + '.' + s.slice(5, 7) : '')
const COMMISSION = 0.3

export default function ToursPage() {
  const [loading, setLoading] = useState(true)
  const [trips, setTrips] = useState<Trip[]>([])
  const [gigs, setGigs] = useState<Gig[]>([])
  const [exps, setExps] = useState<Expense[]>([])
  const [logi, setLogi] = useState<Record<string, Logistics>>({})
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    ;(async () => {
      const { data: g } = await supabase.from('events')
        .select('id,trip_id,date,title,location,price,currency,price_original,start_time,end_time')
        .eq('type', 'gig').not('trip_id', 'is', null).order('date')
      const myGigs = (g ?? []) as Gig[]
      const ids = [...new Set(myGigs.map(x => x.trip_id))]
      if (!ids.length) { setLoading(false); return }
      const [{ data: t }, { data: x }, { data: l }] = await Promise.all([
        supabase.from('trips').select('id,name,start_date,end_date').in('id', ids).order('start_date', { ascending: false }),
        supabase.from('trip_expenses').select('id,trip_id,category,label,amount,currency,amount_ils,artist_ids').in('trip_id', ids).order('created_at'),
        supabase.from('gig_logistics').select('*').in('event_id', myGigs.map(x => x.id)),
      ])
      const c: Record<string, number> = {}
      await Promise.all(ids.map(async id => {
        const { data } = await supabase.rpc('trip_artist_count', { t: id })
        c[id] = Number(data) || 1
      }))
      const lm: Record<string, Logistics> = {}
      ;((l ?? []) as Logistics[]).forEach(r => { lm[r.event_id] = r })
      const tl = (t ?? []) as Trip[]
      setGigs(myGigs); setTrips(tl); setExps((x ?? []) as Expense[]); setLogi(lm); setCounts(c)
      // open the nearest upcoming (or latest) trip by default
      const today = new Date().toISOString().slice(0, 10)
      const upcoming = [...tl].filter(tr => (tr.end_date ?? tr.start_date ?? '') >= today).sort((a, b) => (a.start_date ?? '').localeCompare(b.start_date ?? ''))[0]
      setOpen((upcoming ?? tl[0])?.id ?? null)
      setLoading(false)
    })()
  }, [])

  return (
    <div>
      <h1 className="ios-large">טורים</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginTop: 2 }}>מתעדכן אוטומטית מהסוכנות. לשינויים, דברו עם אור.</p>

      {loading && <p className="mt-6" style={{ color: 'var(--text-secondary)' }}>טוען…</p>}
      {!loading && !trips.length && (
        <div className="ios-group mt-5"><div className="ios-row" style={{ color: 'var(--text-secondary)', fontSize: 15 }}>אין עדיין טורים. כשאור יוסיף טור, הוא יופיע כאן.</div></div>
      )}

      {trips.map(t => {
        const tg = gigs.filter(g => g.trip_id === t.id)
        const tx = exps.filter(e => e.trip_id === t.id).map(e => {
          const share = e.artist_ids && e.artist_ids.length ? e.artist_ids.length : (counts[t.id] || 1)
          return { ...e, mine: Number(e.amount_ils || 0) / share, shared: share > 1 }
        })
        const inc = tg.reduce((s, g) => s + Number(g.price || 0), 0)
        const ex = tx.reduce((s, e) => s + e.mine, 0)
        const net = inc - ex
        const com = Math.max(0, net) * COMMISSION
        const isOpen = open === t.id
        return (
          <section key={t.id} className="mt-5">
            <button onClick={() => setOpen(isOpen ? null : t.id)} className="w-full text-right"
              style={{ background: 'var(--bg-card)', borderRadius: isOpen ? '22px 22px 0 0' : 22, padding: '16px 18px' }} aria-expanded={isOpen}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate" style={{ fontSize: 19, fontWeight: 700 }}>{t.name}</div>
                  <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {d(t.start_date)}{t.end_date && t.end_date !== t.start_date ? ' – ' + d(t.end_date) : ''} · {tg.length} {tg.length === 1 ? 'הופעה' : 'הופעות'}
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>נשאר לך</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent)' }}>{ils(net - com)}</div>
                </div>
              </div>
            </button>

            {isOpen && (
              <div style={{ background: 'var(--bg-card)', borderRadius: '0 0 22px 22px', borderTop: '0.5px solid var(--sep)', paddingBottom: 6 }}>
                {/* route: gigs in order with their logistics */}
                {tg.map((g, i) => {
                  const L = logi[g.id]
                  const lines: [string, string | undefined][] = L ? [
                    ['טיסה הלוך', [L.flight_in, L.arrival_at].filter(Boolean).join(' · ')],
                    ['מלון', [L.hotel, L.hotel_nights && `${L.hotel_nights} לילות`, L.hotel_address].filter(Boolean).join(' · ')],
                    ['איסוף', L.pickup],
                    ['שעת סט', L.set_time],
                    ['כתובת המקום', L.venue_address],
                    ['איש קשר', L.local_contact],
                    ['טיסה חזור', [L.flight_out, L.departure_at].filter(Boolean).join(' · ')],
                    ['הערות', L.notes],
                  ] : []
                  const shown = lines.filter(([, v]) => v)
                  return (
                    <div key={g.id} className="flex gap-3 px-4 pt-4">
                      <div className="flex flex-col items-center shrink-0" style={{ width: 14 }}>
                        <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--accent)', marginTop: 5 }} />
                        {i < tg.length - 1 && <span className="flex-1" style={{ width: 2, background: 'var(--fill)', marginTop: 4 }} />}
                      </div>
                      <div className="flex-1 min-w-0 pb-3">
                        <div className="flex justify-between gap-2">
                          <div className="min-w-0">
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{d(g.date)}{g.location ? ` · ${g.location}` : ''}</div>
                            <div className="truncate" style={{ fontSize: 17, fontWeight: 600 }}>{g.title}</div>
                          </div>
                          <div className="text-left shrink-0" style={{ fontSize: 15 }}>
                            {g.currency && g.currency !== 'ILS' ? money(g.price_original || 0, g.currency) : ils(g.price || 0)}
                          </div>
                        </div>
                        {shown.length ? (
                          <div className="mt-2" style={{ background: 'var(--bg-page)', borderRadius: 12, padding: '4px 12px' }}>
                            {shown.map(([k, v]) => (
                              <div key={k} className="flex justify-between gap-3 py-2" style={{ fontSize: 14, borderBottom: '0.5px solid var(--sep)' }}>
                                <span style={{ color: 'var(--text-secondary)' }} className="shrink-0">{k}</span>
                                <span className="text-left" style={{ whiteSpace: 'pre-wrap', unicodeBidi: 'plaintext' }}>{v}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-1.5" style={{ fontSize: 13, color: 'var(--text-muted)' }}>הלוגיסטיקה עוד לא עודכנה</div>
                        )}
                      </div>
                    </div>
                  )
                })}

                <div className="ios-section" style={{ marginTop: 10 }}>הוצאות</div>
                <div className="mx-4" style={{ background: 'var(--bg-page)', borderRadius: 14, overflow: 'hidden' }}>
                  {!tx.length && <div className="ios-row" style={{ color: 'var(--text-secondary)', fontSize: 15 }}>אין הוצאות</div>}
                  {tx.map(e => {
                    const c = CAT[e.category] ?? CAT.other
                    return (
                      <div key={e.id} className="ios-row">
                        <span className="grid place-items-center shrink-0" style={{ width: 30, height: 30, borderRadius: 8, background: c.color, color: '#fff', fontSize: 15 }}>{c.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="ios-t" style={{ fontSize: 16 }}>{e.label || c.label}</div>
                          {(e.shared || e.currency !== 'ILS') && (
                            <div className="ios-s">{[e.currency !== 'ILS' ? money(e.amount, e.currency) : '', e.shared ? 'החלק שלך' : ''].filter(Boolean).join(' · ')}</div>
                          )}
                        </div>
                        <span style={{ fontSize: 16 }}>{ils(e.mine)}</span>
                      </div>
                    )
                  })}
                </div>

                <div className="ios-section">סיכום</div>
                <div className="mx-4 mb-3" style={{ background: 'var(--bg-page)', borderRadius: 14, overflow: 'hidden' }}>
                  {[['הכנסות', ils(inc)], ['הוצאות', '−' + ils(ex)], ['רווח נטו', ils(net)], ['לסוכנות (30%)', '−' + ils(com)]].map(([k, v]) => (
                    <div key={k} className="ios-row" style={{ minHeight: 44 }}><span className="flex-1" style={{ fontSize: 16 }}>{k}</span><span style={{ fontSize: 16 }}>{v}</span></div>
                  ))}
                  <div className="ios-row" style={{ minHeight: 48 }}><span className="flex-1" style={{ fontSize: 17, fontWeight: 600 }}>נשאר לך</span><span style={{ fontSize: 17, fontWeight: 700, color: 'var(--accent)' }}>{ils(net - com)}</span></div>
                </div>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
