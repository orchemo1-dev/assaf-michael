'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import type { MarketingItem } from '@/lib/types'
import BottomSheet from '@/components/ui/BottomSheet'
import { Chips, Seg, Header } from '@/components/ui/ios'
import { Link, Bulb, Photo, Bookmark, Star, ExternalLink } from 'tabler-icons-react'

const TYPES = [
  { value: 'reference',  label: 'רפרנסים', one: 'רפרנס' },
  { value: 'idea',       label: 'רעיונות', one: 'רעיון' },
  { value: 'link',       label: 'קישורים', one: 'קישור' },
  { value: 'photo',      label: 'תמונות', one: 'תמונה' },
  { value: 'my_content', label: 'תוכן שלי', one: 'תוכן שלי' },
]
const META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  reference:  { icon: Bookmark, color: '#4440a8', bg: '#ecebfd' },
  idea:       { icon: Bulb,     color: '#9a5a00', bg: '#fff1dc' },
  link:       { icon: Link,     color: '#0369a1', bg: '#e0f2fe' },
  photo:      { icon: Photo,    color: '#1d7a3a', bg: '#e3f6e8' },
  my_content: { icon: Star,     color: '#b42318', bg: '#fde8e8' },
}
const EMPTY_FORM = { type: 'reference', title: '', description: '', url: '' }
const host = (u?: string) => { try { return u ? new URL(u).hostname.replace('www.', '') : '' } catch { return u ?? '' } }

export default function MarketingPage() {
  const [items, setItems] = useState<MarketingItem[]>([])
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [editItem, setEditItem] = useState<MarketingItem | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const { data } = await createClient().from('marketing').select('*').order('created_at', { ascending: false })
    setItems((data ?? []) as MarketingItem[])
  }
  useEffect(() => { load() }, [])

  const openAdd = () => { setEditItem(null); setForm({ ...EMPTY_FORM, type: filter === 'all' ? 'reference' : filter }); setShowForm(true) }
  const openEdit = (i: MarketingItem) => { setEditItem(i); setForm({ type: i.type, title: i.title, description: i.description ?? '', url: i.url ?? '' }); setShowForm(true) }
  const save = async () => {
    setSaving(true)
    const sb = createClient()
    if (editItem) await sb.from('marketing').update(form).eq('id', editItem.id)
    else { const { data: { user } } = await sb.auth.getUser(); await sb.from('marketing').insert({ ...form, created_by: user?.id }) }
    setSaving(false); setShowForm(false); load()
  }
  const remove = async () => {
    if (!editItem || !confirm('למחוק?')) return
    await createClient().from('marketing').delete().eq('id', editItem.id)
    setShowForm(false); load()
  }

  const list = filter === 'all' ? items : items.filter(i => i.type === filter)

  return (
    <div>
      <Header title="מרקטינג" onAdd={openAdd} />
      <Chips items={[{ value: 'all', label: 'הכל' }, ...TYPES.map(t => ({ value: t.value, label: t.label }))]} value={filter} onChange={setFilter} />

      {!list.length && <div className="ios-group mt-5"><button onClick={openAdd} className="ios-row" style={{ color: 'var(--text-secondary)', fontSize: 15 }}>עוד אין כאן כלום. <span style={{ color: 'var(--accent)' }}>הוספה</span></button></div>}
      <div className="grid grid-cols-2 gap-2.5 mt-3">
        {list.map(i => {
          const m = META[i.type] ?? META.reference
          const Icon = m.icon
          const label = TYPES.find(t => t.value === i.type)?.one ?? ''
          return (
            <div key={i.id} role="button" tabIndex={0} onClick={() => openEdit(i)} className="text-right flex flex-col"
              style={{ background: 'var(--bg-card)', borderRadius: 16, padding: 12, cursor: 'pointer', minWidth: 0 }}>
              <div className="flex items-center justify-between">
                <span className="grid place-items-center" style={{ width: 32, height: 32, borderRadius: 9, background: m.bg, color: m.color }}><Icon size={17} /></span>
                {i.url && <a href={i.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} aria-label="פתיחת הקישור" style={{ color: 'var(--accent)' }}><ExternalLink size={18} /></a>}
              </div>
              <div dir="auto" style={{ fontSize: 15, fontWeight: 600, marginTop: 8, textAlign: 'right', overflowWrap: 'anywhere' }}>{i.title}</div>
              {i.description && <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{i.description}</div>}
              {i.url && !i.description && <div dir="ltr" style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2, textAlign: 'right' }}>{host(i.url)}</div>}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 'auto', paddingTop: 8 }}>{label}</div>
            </div>
          )
        })}
      </div>

      {showForm && (
        <BottomSheet grouped closeLabel="ביטול" onClose={() => setShowForm(false)} title={editItem ? 'עריכה' : 'חדש במרקטינג'}
          action={{ label: saving ? 'שומר…' : 'שמירה', bold: true, onClick: save, disabled: saving || !form.title }}>
          <div className="mx-4 mt-2"><Seg items={TYPES.map(t => ({ value: t.value, label: t.one }))} value={form.type} onChange={v => setForm(f => ({ ...f, type: v }))} /></div>
          <div className="ios-group mx-4 mt-4">
            <label className="ios-field full"><input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="כותרת" /></label>
            <label className="ios-field full"><textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="תיאור" /></label>
            <label className="ios-field full"><input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="קישור (https://…)" dir="ltr" inputMode="url" style={{ textAlign: 'right' }} /></label>
          </div>
          {editItem?.url && <div className="ios-group mx-4 mt-6"><a href={editItem.url} target="_blank" rel="noreferrer" className="ios-row justify-center" style={{ color: 'var(--accent)' }}>פתיחת הקישור</a></div>}
          {editItem && <div className="ios-group mx-4 mt-3"><button onClick={remove} className="ios-row justify-center" style={{ color: 'var(--accent)' }}>מחיקה</button></div>}
        </BottomSheet>
      )}
    </div>
  )
}
