'use client'

import { usePathname } from 'next/navigation'

// Calendar and "More" draw their own iOS-style header; the other pages get the same margins and top spacing here.
const OWN_HEADER = ['/calendar', '/more']

export default function PageFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (OWN_HEADER.some(p => pathname.startsWith(p))) return <>{children}</>
  return <div className="px-4" style={{ paddingTop: 'calc(max(env(safe-area-inset-top), 12px) + 44px)' }}>{children}</div>
}
