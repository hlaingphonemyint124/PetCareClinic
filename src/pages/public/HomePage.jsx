import Doctors from '../../components/public/Doctors'
import Navbar from '../../components/layout/Navbar'
import Hero from '../../components/public/Hero'
import {
  ServicesSection, VetsSection, FacilitiesSection,
  TestimonialsSection, BlogSection, FAQSection,
  LocationSection, CTASection, Footer,
} from '../../components/public/page-sections'

export function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-1)]">
      <Navbar />
      <Hero />
      <ServicesSection />
      <section className="py-16 sm:py-24">
        <h2 className="font-display text-3xl sm:text-5xl text-center mb-10">Meet our veterinarians</h2>
        <Doctors />
      </section>
      <FacilitiesSection />
      <BlogSection />
      <FAQSection />
      <LocationSection />
      <CTASection />
      <Footer />
    </div>
  )
}
