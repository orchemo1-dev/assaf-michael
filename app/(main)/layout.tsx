import TabBar from '@/components/ui/TabBar'
import PageFrame from '@/components/ui/PageFrame'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-page)' }}>
      <main className="max-w-xl mx-auto" style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}>
        <PageFrame>{children}</PageFrame>
      </main>
      <TabBar />
    </div>
  )
}
