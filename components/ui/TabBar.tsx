'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { Calendar, Checkbox, Plane, CurrencyShekel, Dots } from 'tabler-icons-react'

const TABS = [
  { href: '/calendar', label: 'יומן', icon: Calendar, match: ['/calendar'] },
  { href: '/tasks', label: 'משימות', icon: Checkbox, match: ['/tasks'] },
  { href: '/tours', label: 'טורים', icon: Plane, match: ['/tours'] },
  { href: '/finance', label: 'כסף', icon: CurrencyShekel, match: ['/finance'] },
  { href: '/more', label: 'עוד', icon: Dots, match: ['/more', '/epk', '/marketing', '/contacts', '/shows'] },
]

export default function TabBar() {
  const pathname = usePathname()

  // Block accidental pinch-zoom (iOS Safari ignores user-scalable=no); double-tap zoom is off via CSS touch-action.
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault()
    const multi = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault() }
    document.addEventListener('gesturestart', stop)
    document.addEventListener('gesturechange', stop)
    document.addEventListener('touchmove', multi, { passive: false })
    return () => {
      document.removeEventListener('gesturestart', stop)
      document.removeEventListener('gesturechange', stop)
      document.removeEventListener('touchmove', multi)
    }
  }, [])

  // Pull down at the top of the page to reload (works in the home-screen app too).
  // Coming back to the app after more than a minute also reloads, unless a sheet is open.
  useEffect(() => {
    const ind = document.createElement('div')
    ind.setAttribute('aria-hidden', 'true')
    Object.assign(ind.style, { position: 'fixed', top: 'env(safe-area-inset-top)', left: '50%', zIndex: '70', width: '38px', height: '38px', borderRadius: '50%',
      background: '#fff', boxShadow: '0 4px 14px rgba(0,0,0,.15)', display: 'grid', placeItems: 'center', fontSize: '18px', color: 'var(--accent)',
      transform: 'translate(-50%,-60px)', opacity: '0', pointerEvents: 'none' })
    const arrow = document.createElement('span')
    arrow.textContent = '↓'
    arrow.style.transition = 'transform .15s'
    ind.appendChild(arrow)
    document.body.appendChild(ind)
    const TH = 75
    let y0: number | null = null, d = 0
    const blocked = () => !!document.querySelector('[role="dialog"]')
    const start = (e: TouchEvent) => { y0 = window.scrollY <= 0 && e.touches.length === 1 && !blocked() ? e.touches[0].clientY : null; d = 0 }
    const move = (e: TouchEvent) => {
      if (y0 == null) return
      d = e.touches[0].clientY - y0
      if (d <= 0 || window.scrollY > 0) { ind.style.opacity = '0'; return }
      ind.style.transition = 'none'
      ind.style.transform = `translate(-50%,${Math.min(d * 0.6, 80) - 50}px)`
      ind.style.opacity = String(Math.min(1, d / TH))
      arrow.style.transform = d > TH ? 'rotate(180deg)' : 'none'
    }
    const end = () => {
      if (y0 == null) return
      y0 = null
      if (d > TH) {
        arrow.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 700, iterations: Infinity })
        ind.style.transition = 'transform .2s'
        ind.style.transform = 'translate(-50%,14px)'
        setTimeout(() => location.reload(), 250)
      } else {
        ind.style.transition = 'transform .2s, opacity .2s'
        ind.style.transform = 'translate(-50%,-60px)'
        ind.style.opacity = '0'
      }
      d = 0
    }
    let hiddenAt = 0
    const vis = () => {
      if (document.hidden) { hiddenAt = Date.now(); return }
      if (hiddenAt && Date.now() - hiddenAt > 60000 && !blocked()) location.reload()
    }
    document.addEventListener('touchstart', start, { passive: true })
    document.addEventListener('touchmove', move, { passive: true })
    document.addEventListener('touchend', end)
    document.addEventListener('visibilitychange', vis)
    return () => {
      document.removeEventListener('touchstart', start)
      document.removeEventListener('touchmove', move)
      document.removeEventListener('touchend', end)
      document.removeEventListener('visibilitychange', vis)
      ind.remove()
    }
  }, [])
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-5"
      style={{
        background: 'rgba(249,249,251,0.86)',
        backdropFilter: 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: 'saturate(180%) blur(20px)',
        borderTop: '0.5px solid var(--sep)',
        paddingTop: 7,
        paddingBottom: 'max(env(safe-area-inset-bottom), 10px)',
      }}
    >
      {TABS.map(({ href, label, icon: Icon, match }) => {
        const on = match.some(m => pathname.startsWith(m))
        return (
          <Link key={href} href={href} className="flex flex-col items-center gap-[3px]"
            style={{ color: on ? 'var(--accent)' : '#8e8e93', fontSize: 10.5, fontWeight: 500 }}
            aria-current={on ? 'page' : undefined}>
            <Icon size={26} strokeWidth={on ? 2.1 : 1.7} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
