'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import type { Contact } from '@/lib/types'
import BottomSheet from '@/components/ui/BottomSheet'
import { Chips, Header } from '@/components/ui/ios'
import { BrandWhatsapp, Phone, Mail, Search } from 'tabler-icons-react'

const CATEGORIES = ['פרומוטר – פסטיבלים', 'מועדון', 'אירועי חברה', 'לייבל', 'אולפן', 'מדיה', 'אחר']
const EMPTY_FORM = { name: '', role: '', company: '', category: 'מועדון', phone: '', email: '', notes: '' }
const AV_COLORS = ['#5856d6', '#30b158', '#f29a0a', '#e5484d', '#2f9bb3', '#af52de']

const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
const colorFor = (n: string) => AV_COLORS[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % AV_COLORS.length]
const waLink = (phone: string) => {
  let p = phone.replace(/[^\d+]/g, '')
  if (p.startsWith('0')) p = '972' + p.slice(1)
  return 'https://wa.me/' + p.replace('+', '')
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<Contact | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Contact | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const { data } = await createClient().from('contacts').select('*').order('name')
    setContacts((data ?? []) as Contact[])
  }
  useEffect(() => { load() }, [])

  const openAdd = () => { setEditing(null); setForm({ ...EMPTY_FORM }); setShowForm(true) }
  const openEdit = (c: Contact) => {
    setOpen(null); setEditing(c)
    setForm({ name: c.name, role: c.role ?? '', company: c.company ?? '', category: c.category, phone: c.phone ?? '', email: c.email ?? '', notes: c.notes ?? '' })
    setShowForm(true)
  }
  const save = async () => {
    setSaving(true)
    const sb = createClient()
    if (editing) await sb.from('contacts').update(form).eq('id', editing.id)
    else { const { data: { user } } = await sb.auth.getUser(); await sb.from('contacts').insert({ ...form, created_by: user?.id }) }
    setSaving(false); setShowForm(false); load()
  }
  const remove = async (c: Contact) => {
    if (!confirm(`למחוק את ${c.name}?`)) return
    await createClient().from('contacts').delete().eq('id', c.id)
    setOpen(null); load()
  }

  const q = search.trim().toLowerCase()
  const filtered = contacts.filter(c =>
    (filter === 'all' || c.category === filter) &&
    (!q || [c.name, c.role, c.company, c.phone].some(v => (v ?? '').toLowerCase().includes(q))))
  const groups = CATEGORIES.concat(contacts.map(c => c.category).filter(c => !CATEGORIES.includes(c)))
    .filter((c, i, a) => a.indexOf(c) === i)
    .map(cat => ({ cat, list: filtered.filter(c => c.category === cat) }))
    .filter(g => g.list.length)

  const set = (k: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <Header title="אנשי קשר" onAdd={openAdd} addLabel="איש קשר חדש" />
      <label className="flex items-center gap-2 mb-3" style={{ background: 'var(--fill)', borderRadius: 10, padding: '8px 10px', color: 'var(--text-secondary)' }}>
        <Search size={17} />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="חיפוש" style={{ border: 0, outline: 0, background: 'none', fontSize: 17, flex: 1, color: 'var(--text-primary)' }} />
      </label>
      <Chips items={[{ value: 'all', label: 'הכל' }, ...CATEGORIES.map(c => ({ value: c, label: c }))]} value={filter} onChange={setFilter} />

      {!groups.length && <div className="ios-group mt-5"><div className="ios-row" style={{ color: 'var(--text-secondary)', fontSize: 15 }}>{q ? 'לא נמצאו תוצאות' : 'אין עדיין אנשי קשר'}</div></div>}
      {groups.map(g => (
        <div key={g.cat}>
          <div className="ios-section">{g.cat}</div>
          <div className="ios-group">
            {g.list.map(c => (
              <div key={c.id} className="ios-row" role="button" tabIndex={0} onClick={() => setOpen(c)} style={{ cursor: 'pointer' }}>
                <span className="grid place-items-center shrink-0" style={{ width: 38, height: 38, borderRadius: '50%', background: colorFor(c.name), color: '#fff', fontWeight: 600, fontSize: 14 }}>{initials(c.name)}</span>
                <div className="flex-1 min-w-0">
                  <div className="ios-t" dir="auto" style={{ textAlign: 'right' }}>{c.name}</div>
                  {(c.role || c.company) && <div className="ios-s truncate">{[c.role, c.company].filter(Boolean).join(' · ')}</div>}
                </div>
                {c.phone && <>
                  <a href={`tel:${c.phone}`} onClick={e => e.stopPropagation()} aria-label={`שיחה ל${c.name}`} className="grid place-items-center shrink-0" style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent)' }}><Phone size={17} /></a>
                  <a href={waLink(c.phone)} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} aria-label={`וואטסאפ ל${c.name}`} className="grid place-items-center shrink-0" style={{ width: 34, height: 34, borderRadius: '50%', background: '#e3f6e8', color: '#1d7a3a' }}><BrandWhatsapp size={17} /></a>
                </>}
              </div>
            ))}
          </div>
        </div>
      ))}

      {open && (
        <BottomSheet grouped onClose={() => setOpen(null)} title="איש קשר" action={{ label: 'עריכה', onClick: () => openEdit(open) }}>
          <div className="text-center pt-2 px-4">
            <span className="inline-grid place-items-center" style={{ width: 72, height: 72, borderRadius: '50%', background: colorFor(open.name), color: '#fff', fontWeight: 600, fontSize: 26 }}>{initials(open.name)}</span>
            <h2 dir="auto" style={{ fontSize: 24, fontWeight: 700, margin: '10px 0 2px' }}>{open.name}</h2>
            <p style={{ color: 'var(--text-secondary)' }}>{[open.role, open.company].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 m-4">
            {[
              { l: 'שיחה', I: Phone, h: open.phone ? `tel:${open.phone}` : undefined },
              { l: 'וואטסאפ', I: BrandWhatsapp, h: open.phone ? waLink(open.phone) : undefined },
              { l: 'מייל', I: Mail, h: open.email ? `mailto:${open.email}` : undefined },
            ].map(({ l, I, h }) => (
              <a key={l} href={h} target={h?.startsWith('http') ? '_blank' : undefined} rel="noreferrer"
                style={{ background: 'var(--bg-card)', borderRadius: 12, padding: '10px 0 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: 'var(--accent)', fontSize: 12, fontWeight: 500, opacity: h ? 1 : .35, pointerEvents: h ? 'auto' : 'none' }}>
                <I size={22} />{l}
              </a>
            ))}
          </div>
          <div className="ios-group mx-4">
            {open.phone && <div className="ios-row"><div className="flex-1"><div className="ios-s" style={{ margin: 0 }}>טלפון</div><div dir="ltr" style={{ fontSize: 16, textAlign: 'right' }}>{open.phone}</div></div></div>}
            {open.email && <div className="ios-row"><div className="flex-1"><div className="ios-s" style={{ margin: 0 }}>מייל</div><div dir="ltr" style={{ fontSize: 16, textAlign: 'right' }}>{open.email}</div></div></div>}
            <div className="ios-row"><div className="flex-1"><div className="ios-s" style={{ margin: 0 }}>קטגוריה</div><div style={{ fontSize: 16 }}>{open.category}</div></div></div>
            {open.notes && <div className="ios-row"><div className="flex-1"><div className="ios-s" style={{ margin: 0 }}>הערות</div><div style={{ fontSize: 16, whiteSpace: 'pre-wrap' }}>{open.notes}</div></div></div>}
          </div>
          <div className="ios-group mx-4 mt-6"><button onClick={() => remove(open)} className="ios-row justify-center" style={{ color: 'var(--accent)' }}>מחיקת איש הקשר</button></div>
        </BottomSheet>
      )}

      {showForm && (
        <BottomSheet grouped closeLabel="ביטול" onClose={() => setShowForm(false)} title={editing ? 'עריכת איש קשר' : 'איש קשר חדש'}
          action={{ label: saving ? 'שומר…' : 'שמירה', bold: true, onClick: save, disabled: saving || !form.name }}>
          <div className="ios-group mx-4 mt-2">
            <label className="ios-field full"><input value={form.name} onChange={set('name')} placeholder="שם" /></label>
            <label className="ios-field full"><input value={form.role} onChange={set('role')} placeholder="תפקיד" /></label>
            <label className="ios-field full"><input value={form.company} onChange={set('company')} placeholder="מקום / חברה" /></label>
          </div>
          <div className="ios-section">פרטי קשר</div>
          <div className="ios-group mx-4">
            <label className="ios-field full"><input value={form.phone} onChange={set('phone')} placeholder="טלפון" inputMode="tel" dir="ltr" style={{ textAlign: 'right' }} /></label>
            <label className="ios-field full"><input value={form.email} onChange={set('email')} placeholder="מייל" inputMode="email" dir="ltr" style={{ textAlign: 'right' }} /></label>
          </div>
          <div className="ios-section">עוד</div>
          <div className="ios-group mx-4">
            <label className="ios-field">קטגוריה<select value={form.category} onChange={set('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label className="ios-field full"><textarea rows={3} value={form.notes} onChange={set('notes')} placeholder="הערות" /></label>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}
