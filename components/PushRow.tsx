'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Bell, ChevronLeft } from 'tabler-icons-react'

// Phone notifications: new gig in the calendar, gig tomorrow, receipt issued
const VAPID_PUBLIC = 'BDdB-Mn3XtJNgDymVB0Z3q_KqmW3HaXdjIBEy3QSjKRLkS0Uq3uE35FcsbJ_A2mCXmtMtmVXasdk37Ox4z-MdP0'
const PUSH_FN = 'https://bqmktejmudhnkypatawn.supabase.co/functions/v1/daily-receipts'

const keyBytes = (k: string) => {
  const b = atob(k.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (k.length % 4)) % 4))
  return Uint8Array.from(b, c => c.charCodeAt(0))
}

export default function PushRow() {
  const [state, setState] = useState<'unknown' | 'on' | 'off' | 'busy'>('unknown')

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) { setState('off'); return }
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(r => r.pushManager.getSubscription()).then(s => setState(s ? 'on' : 'off')).catch(() => setState('off'))
  }, [])

  const enable = async () => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      alert(ios && !standalone
        ? 'באייפון ההתראות עובדות רק כשהאפליקציה במסך הבית:\n\n1. בספארי לוחצים על כפתור השיתוף\n2. "הוספה למסך הבית"\n3. פותחים מהאייקון החדש ולוחצים שוב כאן'
        : 'הדפדפן הזה לא תומך בהתראות.')
      return
    }
    setState('busy')
    try {
      const perm = await Notification.requestPermission() // first, right on the tap
      if (perm !== 'granted') { alert('ההתראות חסומות. אפשר לאשר אותן בהגדרות של הטלפון.'); setState('off'); return }
      await navigator.serviceWorker.register('/sw.js')
      const reg = await navigator.serviceWorker.ready // wait until the worker is active
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC) }))
      const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
      const sb = createClient()
      const { data: u } = await sb.auth.getUser()
      await sb.from('push_subscriptions').upsert({ user_id: u.user?.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, device: ios ? 'iPhone' : 'web' }, { onConflict: 'endpoint' })
      const { data: s } = await sb.auth.getSession()
      const r = await fetch(PUSH_FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (s.session?.access_token || '') }, body: JSON.stringify({ test: true, url: location.origin + '/shows' }) }).then(r => r.json())
      setState('on')
      alert(r.sent ? '✅ ההתראות פועלות. עכשיו אמורה להגיע התראת בדיקה.' : 'נרשמת להתראות. אם התראת הבדיקה לא הגיעה, נסה שוב.')
    } catch (e) {
      alert('לא הצלחתי להפעיל התראות: ' + (e as Error).message); setState('off')
    }
  }

  return (
    <button onClick={enable} className="ios-row w-full text-right">
      <span className="grid place-items-center shrink-0" style={{ width: 30, height: 30, borderRadius: 8, background: '#ff9f0a', color: '#fff' }}>
        <Bell size={18} />
      </span>
      <span className="flex-1">
        <span className="ios-t block">התראות לטלפון</span>
        <span className="block" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {state === 'on' ? '✓ פועל · גיג חדש, תזכורת יום לפני, קבלה שיצאה' : state === 'busy' ? 'מפעיל…' : 'גיג חדש, תזכורת יום לפני, קבלה שיצאה'}
        </span>
      </span>
      <ChevronLeft size={18} style={{ color: 'var(--text-muted)' }} />
    </button>
  )
}
