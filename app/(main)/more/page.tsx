'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import LargeTitle from '@/components/ui/LargeTitle'
import PushRow from '@/components/PushRow'
import { Microphone2, Speakerphone, Users, History, ChevronLeft, CalendarPlus } from 'tabler-icons-react'

const ITEMS = [
  { href: '/epk', label: 'פרס קיט ו-EPK', icon: Microphone2, color: 'var(--accent)' },
  { href: '/marketing', label: 'מרקטינג', icon: Speakerphone, color: 'var(--indigo)' },
  { href: '/contacts', label: 'אנשי קשר', icon: Users, color: 'var(--green)' },
  { href: '/shows', label: 'היסטוריית הופעות', icon: History, color: 'var(--orange)' },
]

const FEED_HOST = 'agency-kappa-gules.vercel.app'

export default function MorePage() {
  const router = useRouter()
  const [cal, setCal] = useState<{ open: boolean; token?: string; err?: string }>({ open: false })

  const logout = async () => {
    await createClient().auth.signOut()
    router.push('/login')
  }

  const openCal = async () => {
    setCal({ open: true })
    const { data, error } = await createClient()
      .from('calendar_feeds').select('token')
      .eq('artist_id', process.env.NEXT_PUBLIC_ARTIST_ID!).limit(1).maybeSingle()
    if (error || !data) setCal({ open: true, err: 'לא הצלחתי לטעון את היומן. נסה שוב עוד רגע.' })
    else setCal({ open: true, token: data.token })
  }

  const feed = cal.token ? `${FEED_HOST}/api/cal?t=${cal.token}` : ''
  const btn = { display: 'block', width: '100%', padding: '14px', borderRadius: 12, fontWeight: 600, fontSize: 16, textAlign: 'center' as const, marginTop: 10 }

  return (
    <div>
      <LargeTitle title="עוד" />
      <div className="ios-group mx-4 mt-4">
        {ITEMS.map(({ href, label, icon: Icon, color }) => (
          <Link key={href} href={href} className="ios-row">
            <span className="grid place-items-center shrink-0" style={{ width: 30, height: 30, borderRadius: 8, background: color, color: '#fff' }}>
              <Icon size={18} />
            </span>
            <span className="ios-t flex-1">{label}</span>
            <ChevronLeft size={18} style={{ color: 'var(--text-muted)' }} />
          </Link>
        ))}
      </div>

      <div className="ios-group mx-4 mt-4">
        <PushRow />
        <button onClick={openCal} className="ios-row w-full text-right">
          <span className="grid place-items-center shrink-0" style={{ width: 30, height: 30, borderRadius: 8, background: '#a855f7', color: '#fff' }}>
            <CalendarPlus size={18} />
          </span>
          <span className="flex-1">
            <span className="ios-t block">הגיגים ביומן שלי</span>
            <span className="block" style={{ fontSize: 12, color: 'var(--text-muted)' }}>עם תזכורות אוטומטיות</span>
          </span>
          <ChevronLeft size={18} style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>

      <div className="ios-section">חשבון</div>
      <div className="ios-group mx-4">
        <button onClick={logout} className="ios-row"><span className="ios-t" style={{ color: 'var(--accent)' }}>התנתקות</span></button>
      </div>

      {cal.open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: 'rgba(0,0,0,.32)' }} onClick={() => setCal({ open: false })}>
          <div role="dialog" className="w-full max-w-xl" onClick={e => e.stopPropagation()}
            style={{ background: 'var(--bg-card)', borderRadius: '16px 16px 0 0', padding: '18px 18px calc(24px + env(safe-area-inset-bottom))', textAlign: 'center' }}>
            <div style={{ width: 36, height: 5, borderRadius: 3, background: 'var(--text-muted)', margin: '0 auto 14px' }} />
            <div style={{ fontSize: 34 }}>📅</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>להוסיף את הגיגים ליומן?</div>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: '6px 0 6px', lineHeight: 1.5 }}>
              פעם אחת וזהו. כל גיג חדש או שינוי יתעדכן לבד ביומן של הטלפון, עם תזכורת יום לפני ו-3 שעות לפני.
            </p>
            {cal.err && <p style={{ color: 'var(--accent)', fontSize: 14 }}>{cal.err}</p>}
            {!cal.token && !cal.err && <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>טוען…</p>}
            {cal.token && (
              <>
                <a href={`webcal://${feed}`} style={{ ...btn, background: '#111', color: '#fff' }}>אייפון — הוסף ליומן</a>
                <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent('webcal://' + feed)}`} target="_blank" rel="noopener"
                  style={{ ...btn, background: '#e8f0fe', color: '#1a56db' }}>יומן גוגל — הוסף</a>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>באייפון: לוחצים ואז "הירשם". בגוגל: נפתח דף, לוחצים "הוסף".</p>
              </>
            )}
            <button onClick={() => setCal({ open: false })} style={{ marginTop: 10, color: 'var(--accent)', fontSize: 16 }}>סגירה</button>
          </div>
        </div>
      )}
    </div>
  )
}
