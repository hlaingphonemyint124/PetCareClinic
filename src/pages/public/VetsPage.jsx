import Navbar from '../../components/layout/Navbar'
import { Footer } from '../../components/public/page-sections'
import Doctors from '../../components/public/Doctors'

export function VetsPage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <main className="pt-28 pb-20">
        <h1 className="font-display text-4xl sm:text-5xl text-center mb-10">Our doctors</h1>
        <Doctors />
      </main>
      <Footer />
    </div>
  )
}
