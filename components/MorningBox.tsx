'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import type { Event } from '@/lib/types'

// Morning (Green Invoice) — goes through the agency server, which holds the keys
const API = 'https://agency-kappa-gules.vercel.app/api/morning'
const ARTIST = 'assaf-michael'

type MorningFields = {
  morning_doc_id?: string | null
  morning_doc_type?: number | null
  morning_doc_number?: string | null
  morning_doc_url?: string | null
  morning_doc_status?: number | null
  currency?: string | null
  price_original?: number | null
}
export type MEvent = Event & MorningFields
type BankClient = { id: string; name: string; aliases?: string | null; legal_name?: string | null; tax_id?: string | null; address?: string | null; city?: string | null; phone?: string | null }

const DOC_T: Record<number, string> = { 300: 'חשבון עסקה', 400: 'קבלה' }
const PAY_T: Record<string, string> = { '4': 'העברה בנקאית', '1': 'מזומן', '10': 'אפליקציית תשלום (ביט/פייבוקס)', '2': "צ'ק" }
const CUR: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€' }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function callMorning(action: string, payload: Record<string, unknown> = {}): Promise<any> {
  const { data } = await createClient().auth.getSession()
  const r = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (data.session?.access_token || '') },
    body: JSON.stringify({ action, artist: ARTIST, ...payload }),
  })
  const j = await r.json().catch(() => ({ error: 'תשובה לא תקינה מהשרת' }))
  if (!r.ok || j.error) throw new Error(j.error || 'שגיאה ' + r.status)
  return j
}

// gigs with an open transaction account: if Morning shows it closed (receipt issued) → mark paid
export async function syncMorning(gigs: MEvent[]): Promise<boolean> {
  const open = gigs.filter(g => g.morning_doc_id && g.morning_doc_type === 300 && g.payment_status !== 'done')
  if (!open.length) return false
  try {
    const { docs } = await callMorning('status', { ids: open.map(g => g.morning_doc_id) })
    const sb = createClient()
    let changed = false
    for (const g of open) {
      const d = docs?.[g.morning_doc_id as string]
      if (!d || d.error || d.status == null) continue
      if (d.status === 1 || d.status === 2) {
        await sb.from('events').update({ payment_status: 'done', morning_doc_status: d.status }).eq('id', g.id)
        changed = true
      }
    }
    return changed
  } catch { return false }
}

const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', borderRadius: 10, border: '0.5px solid var(--sep)', background: 'var(--bg-card)', fontSize: 14, color: 'var(--text-primary)' }
const lab: React.CSSProperties = { fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 3 }
const btn = (primary: boolean): React.CSSProperties => ({ padding: '8px 14px', borderRadius: 99, fontSize: 13, fontWeight: 600, background: primary ? 'var(--accent)' : 'var(--accent-soft)', color: primary ? '#fff' : 'var(--accent)', border: 'none' })

export default function MorningBox({ g, onDone }: { g: MEvent; onDone: () => void }) {
  const has = !!g.morning_doc_id || g.morning_doc_type === 400
  const canReceipt = !!g.morning_doc_id && g.morning_doc_type === 300 && g.payment_status !== 'done'
  const [open, setOpen] = useState(false)
  const [bank, setBank] = useState<BankClient[]>([])
  const [bankId, setBankId] = useState('')
  const [busy, setBusy] = useState('')
  const [pdf, setPdf] = useState<string | null>(null)
  const d = `${g.date.slice(8, 10)}.${g.date.slice(5, 7)}.${g.date.slice(0, 4)}`
  const [f, setF] = useState({
    type: '400',
    client: g.contact_name || g.title || '',
    description: `הופעה – ${g.title || ''} – ${d}`,
    amount: String(g.price_original ?? g.price ?? ''),
    currency: g.currency || 'ILS',
    payType: '4',
    payDate: new Date().toISOString().slice(0, 10),
  })
  const pickBank = (id: string) => {
    setBankId(id)
    const c = bank.find(x => x.id === id)
    if (c) setF(prev => ({ ...prev, client: c.legal_name || c.name }))
  }
  const openForm = async () => {
    setOpen(true)
    const { data } = await createClient().from('billing_clients').select('*').order('name')
    const list = (data ?? []) as BankClient[]
    setBank(list)
    const hay = [g.title, g.location, g.contact_name].join(' ').toLowerCase()
    const auto = list.find(c => [c.name, ...String(c.aliases || '').split(',')].map(x => x.trim().toLowerCase()).filter(x => x.length > 1).some(x => hay.includes(x)))
    if (auto) { setBankId(auto.id); setF(prev => ({ ...prev, client: auto.legal_name || auto.name })) }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const doc = () => {
    const c = bank.find(x => x.id === bankId)
    return { ...f, type: 400, amount: Number(f.amount), ...(canReceipt ? { linkedId: g.morning_doc_id } : {}),
      ...(c ? { taxId: c.tax_id || '', address: c.address || '', city: c.city || '', phone: c.phone || '' } : {}) }
  }

  const preview = async () => {
    setBusy('preview')
    try {
      const { file } = await callMorning('preview', { doc: doc() })
      const bin = atob(file); const u8 = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i)
      setPdf(URL.createObjectURL(new Blob([u8], { type: 'application/pdf' })))
    } catch (e) { alert('תצוגה מקדימה נכשלה: ' + (e as Error).message) }
    setBusy('')
  }
  const issue = async () => {
    const t = Number(f.type)
    const money = (CUR[f.currency] || f.currency) + Number(f.amount).toLocaleString('he-IL')
    const msg = `קבלה\nלקוח: ${f.client}\nתיאור: ${f.description}\nסכום: ${money}${t === 400 ? `\nתשלום: ${PAY_T[f.payType]} · ${f.payDate}` : ''}\n\nקבלה אי אפשר למחוק אחרי שיצאה. להוציא?`
    if (!confirm(msg)) return
    setBusy('issue')
    try {
      const r = await callMorning('issue', { doc: doc() })
      const p: Record<string, unknown> = { morning_doc_id: r.id, morning_doc_type: t, morning_doc_number: r.number, morning_doc_url: r.url, morning_doc_status: t === 400 ? 1 : 0 }
      if (t === 400) p.payment_status = 'done'
      await createClient().from('events').update(p).eq('id', g.id)
      alert(`✅ ${DOC_T[t]} מס׳ ${r.number} הופק`)
      setOpen(false); setPdf(null); onDone()
    } catch (e) { alert('ההפקה נכשלה: ' + (e as Error).message) }
    setBusy('')
  }

  return (
    <div className="py-2.5" style={{ borderTop: '0.5px solid var(--sep)' }}>
      {has && (
        <div className="flex items-center justify-between gap-2" style={{ fontSize: 14, marginBottom: canReceipt ? 8 : 0 }}>
          <span>🧾 {g.morning_doc_number === 'ידני' ? 'קבלה יצאה (ידנית)' : `${DOC_T[g.morning_doc_type ?? 0] || 'מסמך'} מס׳ ${g.morning_doc_number}`}{g.payment_status === 'done' ? ' · ✅ שולם' : ''}</span>
          {g.morning_doc_url && <a href={g.morning_doc_url} target="_blank" rel="noreferrer" style={btn(false)}>PDF</a>}
        </div>
      )}
      {(!has || canReceipt) && !open && (
        <button onClick={openForm} style={btn(false)}>🧾 הוצא קבלה</button>
      )}
      {open && (
        <div className="grid gap-2.5" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 4 }}>
          <label><span style={lab}>מבנק הלקוחות</span>
            <select value={bankId} onChange={e => pickBank(e.target.value)} style={inp}>
              <option value="">— לקוח חדש —</option>
              {bank.map(c => <option key={c.id} value={c.id}>{c.name}{c.legal_name && c.legal_name !== c.name ? ' · ' + c.legal_name : ''}</option>)}
            </select></label>
          <label><span style={lab}>שם הלקוח</span><input value={f.client} onChange={set('client')} style={inp} /></label>
          <label style={{ gridColumn: '1 / -1' }}><span style={lab}>תיאור</span><input value={f.description} onChange={set('description')} style={inp} /></label>
          <label><span style={lab}>סכום</span><input type="number" min={1} value={f.amount} onChange={set('amount')} style={inp} /></label>
          <label><span style={lab}>מטבע</span>
            <select value={f.currency} onChange={set('currency')} style={inp}>{Object.keys(CUR).map(c => <option key={c} value={c}>{CUR[c]} {c}</option>)}</select></label>
          {f.type === '400' && (<>
            <label><span style={lab}>אמצעי תשלום</span>
              <select value={f.payType} onChange={set('payType')} style={inp}>{Object.entries(PAY_T).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label><span style={lab}>תאריך התשלום</span><input type="date" value={f.payDate} onChange={set('payDate')} style={inp} /></label>
          </>)}
          <div className="flex gap-2 flex-wrap" style={{ gridColumn: '1 / -1' }}>
            <button onClick={preview} disabled={!!busy} style={btn(false)}>{busy === 'preview' ? 'טוען…' : '👁 תצוגה מקדימה'}</button>
            <button onClick={issue} disabled={!!busy || !f.client || !(Number(f.amount) > 0)} style={btn(true)}>{busy === 'issue' ? 'מוציא…' : 'הוצא קבלה'}</button>
            <button onClick={() => { setOpen(false); setPdf(null) }} style={{ ...btn(false), background: 'transparent' }}>ביטול</button>
          </div>
          {pdf && <iframe src={pdf} title="תצוגה מקדימה" style={{ gridColumn: '1 / -1', width: '100%', height: '60vh', border: '0.5px solid var(--sep)', borderRadius: 10 }} />}
        </div>
      )}
    </div>
  )
}
