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
