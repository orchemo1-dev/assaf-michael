'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import LargeTitle from '@/components/ui/LargeTitle'
import { Microphone2, Speakerphone, Users, History, ChevronLeft } from 'tabler-icons-react'

const ITEMS = [
  { href: '/epk', label: 'פרס קיט ו-EPK', icon: Microphone2, color: 'var(--accent)' },
  { href: '/marketing', label: 'מרקטינג', icon: Speakerphone, color: 'var(--indigo)' },
  { href: '/contacts', label: 'אנשי קשר', icon: Users, color: 'var(--green)' },
  { href: '/shows', label: 'היסטוריית הופעות', icon: History, color: 'var(--orange)' },
]

export default function MorePage() {
  const router = useRouter()
  const logout = async () => {
    await createClient().auth.signOut()
    router.push('/login')
  }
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
      <div className="ios-section">חשבון</div>
      <div className="ios-group mx-4">
        <button onClick={logout} className="ios-row"><span className="ios-t" style={{ color: 'var(--accent)' }}>התנתקות</span></button>
      </div>
    </div>
  )
}
