'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import type { Task, TaskStatus } from '@/lib/types'
import BottomSheet from '@/components/ui/BottomSheet'
import { Chips, Seg, Check, Header } from '@/components/ui/ios'
import { ChevronLeft } from 'tabler-icons-react'

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'open', label: 'פתוחות' },
  { value: 'in_progress', label: 'בתהליך' },
  { value: 'done', label: 'הושלמו' },
]
const STATUS_ONE: Record<TaskStatus, string> = { open: 'פתוחה', in_progress: 'בתהליך', done: 'הושלמה' }

const CATEGORIES = ['מוזיקה', 'מרקטינג', 'הופעות', 'צילום', 'פגישות', 'לייבלים']
const CAT_COLORS: Record<string, { bg: string; text: string }> = {
  'מוזיקה':  { bg: '#fde8e8', text: '#b42318' },
  'מרקטינג': { bg: '#dbeafe', text: '#1e40af' },
  'הופעות':  { bg: '#e3f6e8', text: '#1d7a3a' },
  'צילום':   { bg: '#ecebfd', text: '#4440a8' },
  'פגישות':  { bg: '#fff1dc', text: '#9a5a00' },
  'לייבלים': { bg: '#eef0f3', text: '#334155' },
}

const CHECKLIST_SEP = '\n---CHECKLIST---\n'
function parseDesc(raw: string) {
  const idx = raw.indexOf(CHECKLIST_SEP)
  if (idx === -1) return { text: raw, items: [] as string[] }
  return { text: raw.slice(0, idx), items: raw.slice(idx + CHECKLIST_SEP.length).split('\n').filter(Boolean) }
}
function buildDesc(text: string, items: string[]) {
  if (!items.length) return text
  return text + CHECKLIST_SEP + items.join('\n')
}

const EMPTY_FORM = { title: '', category: 'מוזיקה', description: '', status: 'open' as TaskStatus, due_date: '' }

const todayStr = () => new Date().toISOString().slice(0, 10)
const fmt = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`
const dueLabel = (d?: string) => {
  if (!d) return null
  const diff = Math.round((new Date(d + 'T00:00:00').getTime() - new Date(todayStr() + 'T00:00:00').getTime()) / 86400000)
  if (diff < 0) return { text: `באיחור של ${-diff} ימים`, color: 'var(--accent)' }
  if (diff === 0) return { text: 'היום', color: 'var(--accent)' }
  if (diff === 1) return { text: 'מחר', color: 'var(--orange)' }
  if (diff <= 7) return { text: `בעוד ${diff} ימים`, color: 'var(--orange)' }
  return null
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [status, setStatus] = useState<TaskStatus>('open')
  const [cat, setCat] = useState<string>('all')
  const [showForm, setShowForm] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [checklist, setChecklist] = useState<string[]>([])
  const [newItem, setNewItem] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const { data } = await createClient().from('tasks').select('*').order('created_at', { ascending: false })
    setTasks((data ?? []) as Task[])
  }
  useEffect(() => { load() }, [])

  const openAdd = () => {
    setEditTask(null); setForm({ ...EMPTY_FORM, status }); setChecklist([]); setNewItem(''); setShowForm(true)
  }
  const openEdit = (t: Task) => {
    const { text, items } = parseDesc(t.description ?? '')
    setEditTask(t)
    setForm({ title: t.title, category: t.category, description: text, status: t.status, due_date: t.due_date ?? '' })
    setChecklist(items); setNewItem(''); setShowForm(true)
  }

  const save = async () => {
    setSaving(true)
    const sb = createClient()
    const items = newItem.trim() ? [...checklist, `[ ] ${newItem.trim()}`] : checklist
    const description = buildDesc(form.description, items)
    if (editTask) {
      await sb.from('tasks').update({ title: form.title, category: form.category, description, status: form.status, due_date: form.due_date || null }).eq('id', editTask.id)
    } else {
      const { data: { user } } = await sb.auth.getUser()
      await sb.from('tasks').insert({ ...form, description, due_date: form.due_date || null, created_by: user?.id })
    }
    setSaving(false); setShowForm(false); load()
  }

  const toggleDone = async (t: Task) => {
    const next: TaskStatus = t.status === 'done' ? 'open' : 'done'
    setTasks(ts => ts.map(x => x.id === t.id ? { ...x, status: next } : x))
    await createClient().from('tasks').update({ status: next }).eq('id', t.id)
  }

  const remove = async () => {
    if (!editTask || !confirm('למחוק את המשימה?')) return
    await createClient().from('tasks').delete().eq('id', editTask.id)
    setShowForm(false); load()
  }

  const counts = Object.fromEntries(STATUSES.map(s => [s.value, tasks.filter(t => t.status === s.value).length])) as Record<TaskStatus, number>
  const list = tasks
    .filter(t => t.status === status && (cat === 'all' || t.category === cat))
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
  const withDate = list.filter(t => t.due_date)
  const noDate = list.filter(t => !t.due_date)

  const Row = ({ t }: { t: Task }) => {
    const { items } = parseDesc(t.description ?? '')
    const doneN = items.filter(i => i.startsWith('[x]')).length
    const c = CAT_COLORS[t.category] ?? { bg: '#eef0f3', text: '#555' }
    const due = t.status !== 'done' ? dueLabel(t.due_date) : null
    return (
      <div className="ios-row" onClick={() => openEdit(t)} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
        <Check on={t.status === 'done'} onClick={() => toggleDone(t)} label={t.status === 'done' ? 'סימון כלא בוצע' : 'סימון כבוצע'} />
        <div className="flex-1 min-w-0">
          <div className="ios-t" style={t.status === 'done' ? { color: 'var(--text-muted)', textDecoration: 'line-through' } : undefined}>{t.title}</div>
          <div className="ios-s flex items-center gap-1.5 flex-wrap">
            <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 99, background: c.bg, color: c.text }}>{t.category}</span>
            {t.due_date ? <span>עד {fmt(t.due_date)}</span> : <span>בלי תאריך</span>}
            {due && <b style={{ color: due.color, fontWeight: 600 }}>{due.text}</b>}
            {items.length > 0 && <span>· צ׳קליסט {doneN}/{items.length}</span>}
          </div>
        </div>
        <ChevronLeft size={18} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
      </div>
    )
  }

  return (
    <div>
      <Header title="משימות" onAdd={openAdd} addLabel="משימה חדשה" />
      <Seg items={STATUSES.map(s => ({ value: s.value, label: `${s.label} · ${counts[s.value] ?? 0}` }))} value={status} onChange={setStatus} />
      <div className="mt-3">
        <Chips items={[{ value: 'all', label: 'הכל' }, ...CATEGORIES.map(c => ({ value: c, label: c }))]} value={cat} onChange={setCat} />
      </div>

      {!list.length && (
        <div className="ios-group mt-5"><button onClick={openAdd} className="ios-row" style={{ fontSize: 15, color: 'var(--text-secondary)' }}>
          אין כאן משימות. <span style={{ color: 'var(--accent)' }}>הוספת משימה</span></button></div>
      )}
      {withDate.length > 0 && (<>
        <div className="ios-section" style={{ marginInline: 16 }}>לפי תאריך יעד</div>
        <div className="ios-group">{withDate.map(t => <Row key={t.id} t={t} />)}</div>
      </>)}
      {noDate.length > 0 && (<>
        <div className="ios-section" style={{ marginInline: 16 }}>בלי תאריך</div>
        <div className="ios-group">{noDate.map(t => <Row key={t.id} t={t} />)}</div>
      </>)}

      {showForm && (
        <BottomSheet grouped closeLabel="ביטול" onClose={() => setShowForm(false)} title={editTask ? 'משימה' : 'משימה חדשה'}
          action={{ label: saving ? 'שומר…' : 'שמירה', bold: true, onClick: save, disabled: saving || !form.title }}>
          <div className="ios-group mx-4 mt-2">
            <label className="ios-field full"><input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="מה צריך לעשות" /></label>
            <label className="ios-field full"><textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="תיאור" /></label>
          </div>
          <div className="ios-section">סטטוס</div>
          <div className="mx-4"><Seg items={STATUSES.map(s => ({ value: s.value, label: STATUS_ONE[s.value] }))} value={form.status} onChange={v => setForm(f => ({ ...f, status: v }))} /></div>
          <div className="ios-section">פרטים</div>
          <div className="ios-group mx-4">
            <label className="ios-field">קטגוריה
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="ios-field">תאריך יעד<input type="date" dir="ltr" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></label>
          </div>
          <div className="ios-section">צ׳קליסט{checklist.length ? ` · ${checklist.filter(i => i.startsWith('[x]')).length}/${checklist.length}` : ''}</div>
          <div className="ios-group mx-4">
            {checklist.map((it, i) => {
              const done = it.startsWith('[x]'); const label = it.slice(4)
              return (
                <div key={i} className="ios-row">
                  <Check on={done} onClick={() => setChecklist(l => l.map((x, j) => j === i ? (done ? `[ ] ${label}` : `[x] ${label}`) : x))} />
                  <span className="ios-t flex-1" style={done ? { color: 'var(--text-muted)', textDecoration: 'line-through' } : undefined}>{label}</span>
                  <button onClick={() => setChecklist(l => l.filter((_, j) => j !== i))} aria-label="הסרה" style={{ color: 'var(--text-muted)', fontSize: 18 }}>✕</button>
                </div>
              )
            })}
            <div className="ios-row">
              <span style={{ width: 24, textAlign: 'center', color: 'var(--accent)', fontSize: 22 }}>+</span>
              <input value={newItem} onChange={e => setNewItem(e.target.value)} placeholder="פריט חדש"
                onKeyDown={e => { if (e.key === 'Enter' && newItem.trim()) { e.preventDefault(); setChecklist(l => [...l, `[ ] ${newItem.trim()}`]); setNewItem('') } }}
                style={{ border: 0, outline: 0, background: 'none', fontSize: 17, flex: 1 }} />
            </div>
          </div>
          {editTask && (
            <div className="ios-group mx-4 mt-6">
              <button onClick={remove} className="ios-row justify-center" style={{ color: 'var(--accent)' }}>מחיקת המשימה</button>
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  )
}
