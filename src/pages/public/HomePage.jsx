import { lazy } from 'react'
import Navbar from '../../components/layout/Navbar'
import Hero from '../../components/public/Hero'
import Doctors from '../../components/public/Doctors'
import LazySection from '../../components/public/LazySection'
import { Footer } from '../../components/public/page-sections/Footer'

const pick = (load, name) => lazy(() => load().then(m => ({ default: m[name] })))
const Services = pick(() => import('../../components/public/page-sections/ServicesSection'), 'ServicesSection')
const Facilities = pick(() => import('../../components/public/page-sections/FacilitiesSection'), 'FacilitiesSection')
const Blog = pick(() => import('../../components/public/page-sections/BlogSection'), 'BlogSection')
const FAQ = pick(() => import('../../components/public/page-sections/FAQSection'), 'FAQSection')
const Location = pick(() => import('../../components/public/page-sections/LocationSection'), 'LocationSection')
const CTA = pick(() => import('../../components/public/page-sections/CTASection'), 'CTASection')

export function HomePage() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-1)' }}>
      <Navbar />
      <Hero />
      <LazySection><Services /></LazySection>
      <LazySection>
        <section className="py-16 sm:py-24">
          <h2 className="font-display text-3xl sm:text-5xl text-center mb-10">Meet our veterinarians</h2>
          <Doctors row />
        </section>
      </LazySection>
      <LazySection><Facilities /></LazySection>
      <LazySection><Blog /></LazySection>
      <LazySection><FAQ /></LazySection>
      <LazySection><Location /></LazySection>
      <LazySection><CTA /></LazySection>
      <Footer />
    </div>
  )
}
