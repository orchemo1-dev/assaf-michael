'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import BottomSheet from '@/components/ui/BottomSheet'
import { ExternalLink, FileText, ChevronLeft } from 'tabler-icons-react'

const DEFAULT_EPK = {
  bio_en: 'Assaf Michael is a DJ and electronic music producer from Tel Aviv, making waves in the global house scene. Resident DJ of Magical Sunrise and Rabbit TLV. Founder of Connection Community.',
  labels: 'Maccabi House IL, Nervous Records NYC, Three Records UK, Three Hands Records IT, Mau House IL',
  supported_by: 'Keinemusik, Solomun, Hugel, Mau P, Pete Tong, Andrea Oliva, Nick Fanciulli, Adriatique, Camelphat, Mochakk, Louie Vega, Steve Lawler, Elif, Adam Ten, Mita Gami, Yulia Niko',
  rider: 'Pioneer CDJ-3000 × 2, Pioneer DJM-900NXS2, Booth Monitor, Stage Plot on request',
  beatport_chart: '#2 Indie Dance',
  streams: '500K+',
  website: 'assafmichael.com',
}

const LINKS = [
  { label: 'assafmichael.com', url: 'https://assafmichael.com' },
  { label: 'Beatport', url: 'https://www.beatport.com/artist/assaf-michael' },
  { label: 'Spotify', url: 'https://open.spotify.com/artist/search/assaf%20michael' },
  { label: 'Instagram', url: 'https://instagram.com/assafmichael' },
  { label: 'Press Kit (Drive)', url: 'https://drive.google.com/drive/folders/1HdmngwRpI0maUQn4q2W_JS3mz6NvKcAb?usp=drive_link' },
]

export default function EpkPage() {
  const [data, setData] = useState<Record<string, string>>(DEFAULT_EPK)
  const [editing, setEditing] = useState<{ key: string; label: string; multiline: boolean } | null>(null)
  const [editVal, setEditVal] = useState('')
  const [files, setFiles] = useState<Asset[]>([])
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    const sb = createClient()
    sb.from('epk_data').select('*').then(({ data: rows }) => {
      if (!rows?.length) return
      const merged: Record<string, string> = { ...DEFAULT_EPK }
      rows.forEach(r => { if (r.field_value) merged[r.field_name] = r.field_value })
      setData(merged)
    })
    // files the agency uploaded for this artist (materials library in the agency dashboard)
    sb.from('artist_assets').select('id,kind,title,url,storage_path,body,updated_at').eq('is_current', true).order('updated_at', { ascending: false })
      .then(({ data: rows }) => setFiles((rows ?? []) as Asset[]))
  }, [])

  const saveField = async () => {
    if (!editing) return
    const sb = createClient()
    const { data: { user } } = await sb.auth.getUser()
    await sb.from('epk_data').upsert(
      { artist_id: process.env.NEXT_PUBLIC_ARTIST_ID, field_name: editing.key, field_value: editVal, updated_by: user?.id, updated_at: new Date().toISOString() },
      { onConflict: 'artist_id,field_name' }
    )
    setData(d => ({ ...d, [editing.key]: editVal }))
    setEditing(null)
  }
  const edit = (key: string, label: string, multiline = true) => { setEditing({ key, label, multiline }); setEditVal(data[key] ?? '') }
  const copy = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1800) } catch {}
  }
  const openFile = async (f: Asset) => {
    if (f.url) { window.open(f.url, '_blank'); return }
    if (!f.storage_path) return
    const w = window.open('', '_blank')
    const { data: s } = await createClient().storage.from('artist-assets').createSignedUrl(f.storage_path, 3600)
    if (s?.signedUrl) { if (w) w.location.href = s.signedUrl; else window.location.href = s.signedUrl } else w?.close()
  }

  const list = (s?: string) => (s ?? '').split(',').map(x => x.trim()).filter(Boolean)
  const fileRows = files.filter(f => f.kind !== 'bio' && f.kind !== 'bank')
  const textRows = files.filter(f => (f.kind === 'bank' || f.kind === 'bio') && f.body)

  const Actions = ({ k, text, label }: { k: string; text: string; label: string }) => (
    <div className="flex gap-2 mt-2.5">
      <button onClick={() => copy(k, text)} style={pillBtn}>{copied === k ? 'הועתק ✓' : 'העתקה'}</button>
      <button onClick={() => edit(k, label)} style={pillBtn}>עריכה</button>
    </div>
  )

  return (
    <div>
      <h1 className="ios-large mb-1">פרס קיט</h1>

      {fileRows.length > 0 && (<>
        <div className="ios-section">קבצים מהסוכנות</div>
        <div className="ios-group">
          {fileRows.map(f => (
            <button key={f.id} onClick={() => openFile(f)} className="ios-row">
              <span className="grid place-items-center shrink-0" style={{ width: 30, height: 30, borderRadius: 8, background: KIND[f.kind]?.color ?? '#8e8e93', color: '#fff' }}>
                {f.url && !f.storage_path ? <ExternalLink size={16} /> : <FileText size={16} />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="ios-t" dir="auto" style={{ textAlign: 'right' }}>{f.title}</div>
                <div className="ios-s">{KIND[f.kind]?.label ?? 'קובץ'}{f.updated_at ? ` · עודכן ${f.updated_at.slice(8, 10)}.${f.updated_at.slice(5, 7)}` : ''}</div>
              </div>
              <span style={{ color: 'var(--accent)', fontSize: 15 }}>פתיחה</span>
            </button>
          ))}
        </div>
      </>)}
      {textRows.map(f => (
        <div key={f.id}>
          <div className="ios-section">{f.title}</div>
          <div className="ios-group"><div className="ios-row" style={{ display: 'block' }}>
            <p dir="auto" style={{ fontSize: 15, lineHeight: 1.45, whiteSpace: 'pre-wrap', textAlign: 'right' }}>{f.body}</p>
            <button onClick={() => copy(f.id, f.body ?? '')} style={{ ...pillBtn, marginTop: 10 }}>{copied === f.id ? 'הועתק ✓' : 'העתקה'}</button>
          </div></div>
        </div>
      ))}

      <div className="ios-section">ביוגרפיה באנגלית</div>
      <div className="ios-group"><div className="ios-row" style={{ display: 'block' }}>
        <p dir="ltr" style={{ fontSize: 15, lineHeight: 1.45, textAlign: 'left', color: data.bio_en ? 'inherit' : 'var(--text-muted)' }}>{data.bio_en || 'Add a bio'}</p>
        <Actions k="bio_en" text={data.bio_en ?? ''} label="ביוגרפיה באנגלית" />
      </div></div>

      <div className="ios-section">תמיכה מאמנים</div>
      <div className="ios-group"><div className="ios-row" style={{ display: 'block' }}>
        <div className="flex flex-wrap gap-1.5" dir="ltr">
          {list(data.supported_by).map(a => <span key={a} style={tag}>{a}</span>)}
          {!list(data.supported_by).length && <span style={{ color: 'var(--text-muted)' }}>—</span>}
        </div>
        <Actions k="supported_by" text={data.supported_by ?? ''} label="תמיכה מאמנים (מופרד בפסיקים)" />
      </div></div>

      <div className="ios-section">לייבלים</div>
      <div className="ios-group"><div className="ios-row" style={{ display: 'block' }}>
        <div className="flex flex-wrap gap-1.5" dir="ltr">
          {list(data.labels).map(a => <span key={a} style={{ ...tag, background: '#1c1c1e', color: '#fff' }}>{a}</span>)}
          {!list(data.labels).length && <span style={{ color: 'var(--text-muted)' }}>—</span>}
        </div>
        <Actions k="labels" text={data.labels ?? ''} label="לייבלים (מופרד בפסיקים)" />
      </div></div>

      <div className="ios-section">פרטים</div>
      <div className="ios-group">
        {[['beatport_chart', 'Beatport Chart'], ['streams', 'Streams'], ['rider', 'ריידר בקצרה']].map(([k, l]) => (
          <button key={k} onClick={() => edit(k, l, k === 'rider')} className="ios-row">
            <span className="ios-t flex-1">{l}</span>
            <span dir="auto" className="truncate" style={{ maxWidth: '55%', color: 'var(--text-secondary)', fontSize: 15 }}>{data[k] || '—'}</span>
            <ChevronLeft size={18} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
          </button>
        ))}
      </div>

      <div className="ios-section">קישורים</div>
      <div className="ios-group">
        {LINKS.map(l => (
          <a key={l.label} href={l.url} target="_blank" rel="noreferrer" className="ios-row">
            <span className="ios-t flex-1" dir="auto" style={{ color: 'var(--accent)', textAlign: 'right' }}>{l.label}</span>
            <ExternalLink size={17} style={{ color: 'var(--text-muted)' }} />
          </a>
        ))}
      </div>

      {editing && (
        <BottomSheet grouped closeLabel="ביטול" onClose={() => setEditing(null)} title={editing.label} action={{ label: 'שמירה', bold: true, onClick: saveField }}>
          <div className="ios-group mx-4 mt-2">
            <label className="ios-field full">
              {editing.multiline
                ? <textarea rows={8} value={editVal} onChange={e => setEditVal(e.target.value)} dir="auto" autoFocus />
                : <input value={editVal} onChange={e => setEditVal(e.target.value)} dir="auto" autoFocus />}
            </label>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}

type Asset = { id: string; kind: string; title: string; url?: string; storage_path?: string; body?: string; updated_at?: string }
const KIND: Record<string, { label: string; color: string }> = {
  presskit: { label: 'פרס קיט', color: 'var(--accent)' },
  rider:    { label: 'ריידר', color: 'var(--indigo)' },
  photo:    { label: 'תמונות', color: 'var(--green)' },
  logo:     { label: 'לוגו', color: '#1c1c1e' },
  link:     { label: 'קישור', color: 'var(--teal)' },
  other:    { label: 'קובץ', color: '#8e8e93' },
}
const pillBtn: React.CSSProperties = { padding: '6px 12px', borderRadius: 99, background: 'var(--accent-soft)', color: 'var(--accent)', fontSize: 13, fontWeight: 600 }
const tag: React.CSSProperties = { padding: '4px 10px', borderRadius: 99, background: 'var(--bg-page)', fontSize: 13 }
