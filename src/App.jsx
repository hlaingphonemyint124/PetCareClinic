import Extras from './components/shared/Extras'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Suspense, lazy, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { AppProvider, useApp } from './lib/AppContext'
import { LoadingScreen } from './components/shared/UI'

// ── Public pages (eager — they are the landing experience) ───────
import { HomePage } from './pages/public/HomePage'

// ── Dashboard pages (lazy — only loaded when user navigates there) ─
function lazyExport(load, name) {
  return lazy(() => load().then(mod => ({ default: mod[name] })))
}

const AboutPage = lazyExport(() => import('./pages/public/AboutPage'), 'AboutPage')
const ServicesPage = lazyExport(() => import('./pages/public/ServicesPage'), 'ServicesPage')
const VetsPage = lazyExport(() => import('./pages/public/VetsPage'), 'VetsPage')
const BlogPage = lazyExport(() => import('./pages/public/BlogPage'), 'BlogPage')
const BlogDetailPage = lazyExport(() => import('./pages/public/Blogdetailpage'), 'BlogDetailPage')
const ContactPage = lazyExport(() => import('./pages/public/ContactPage'), 'ContactPage')
const BookingPage = lazyExport(() => import('./pages/public/BookingPage'), 'BookingPage')
const LoginPage = lazyExport(() => import('./pages/public/LoginPage'), 'LoginPage')
const RegisterPage = lazyExport(() => import('./pages/public/RegisterPage'), 'RegisterPage')
const ForgotPasswordPage = lazyExport(() => import('./pages/public/PasswordPages'), 'ForgotPasswordPage')
const ResetPasswordPage = lazyExport(() => import('./pages/public/PasswordPages'), 'ResetPasswordPage')
const PortalSelectPage = () => <Navigate to="/login" replace />

// We call import() once per file so the module is only fetched twice max.
const ownerMod = () => import('./pages/OwnerPages')
const dashMod  = () => import('./pages/DashboardPages')

const OwnerDashboard    = lazyExport(ownerMod, 'OwnerDashboard')
const OwnerPets         = lazyExport(ownerMod, 'OwnerPets')
const OwnerRecords      = lazyExport(ownerMod, 'OwnerRecords')
const OwnerVaccines     = lazyExport(ownerMod, 'OwnerVaccines')
const OwnerAppointments = lazyExport(ownerMod, 'OwnerAppointments')
const OwnerBilling      = lazyExport(ownerMod, 'OwnerBilling')

const VetDashboard      = lazyExport(dashMod, 'VetDashboard')
const VetSchedule       = lazyExport(dashMod, 'VetSchedule')
const VetPatients       = lazyExport(dashMod, 'VetPatients')
const VetMedicalRecords = lazyExport(dashMod, 'VetMedicalRecords')
const VetPrescriptions  = lazyExport(dashMod, 'VetPrescriptions')
const VetLabResults     = lazyExport(dashMod, 'VetLabResults')

const ReceptionDashboard = lazyExport(dashMod, 'ReceptionDashboard')
const ReceptionQueue     = lazyExport(dashMod, 'ReceptionQueue')
const ReceptionInvoices  = lazyExport(dashMod, 'ReceptionInvoices')

const AdminDashboard    = lazyExport(dashMod, 'AdminDashboard')
const AdminUsers        = lazyExport(dashMod, 'AdminUsers')
const AdminPets         = lazyExport(dashMod, 'AdminPets')
const AdminServices     = lazyExport(dashMod, 'AdminServices')
const AdminSettings     = lazyExport(dashMod, 'AdminSettings')
const AdminBlog         = lazyExport(dashMod, 'AdminBlog')
const AdminHero         = lazyExport(dashMod, 'AdminHero')
const AdminMessages = lazyExport(dashMod, 'AdminMessages')
const AccountSettings = lazyExport(dashMod, 'AccountSettings')
const ReceptionCustomers = lazyExport(dashMod, 'ReceptionCustomers')
const ReceptionWalkins = lazyExport(dashMod, 'ReceptionWalkins')
const ReceptionAppointments = lazyExport(dashMod, 'ReceptionAppointments')
const AdminVets = lazyExport(dashMod, 'AdminVets')
const AdminInvoices = lazyExport(dashMod, 'AdminInvoices')
const AdminDoctors  = lazyExport(dashMod, 'AdminDoctors')
const AdminAppointments = lazyExport(dashMod, 'AdminAppointments')
const AdminPayments     = lazyExport(dashMod, 'AdminPayments')

// ── Scroll to top on every route change ─────────────────────────
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

// ── Protected route guard ────────────────────────────────────────
function ProtectedRoute({ children, roles }) {
  const { user, loading, getDashboardPath } = useApp()
  if (loading) return <LoadingScreen />
  if (!user)   return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role))
    return <Navigate to={getDashboardPath(user.role)} replace />
  return children
}

function P(roles, Page) {
  return (
    <ProtectedRoute roles={roles}>
      <Page />
    </ProtectedRoute>
  )
}

// ── All routes ───────────────────────────────────────────────────
function AppRoutesInner() {
  const { loading } = useApp()
  const { pathname } = useLocation()
  if (loading) return <LoadingScreen />

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Extras />
      <div key={pathname} className="page-in">
      <Routes>
        {/* Public */}
        <Route path="/"         element={<HomePage />} />
        <Route path="/about"    element={<AboutPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/vets"     element={<VetsPage />} />
        <Route path="/blog"     element={<BlogPage />} />
        <Route path="/blog/:id" element={<BlogDetailPage />} />
        <Route path="/contact"  element={<ContactPage />} />
        <Route path="/booking"  element={<BookingPage />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/portals"  element={<PortalSelectPage />} />

        {/* Owner */}
        <Route path="/dashboard/settings" element={P(['owner', 'vet', 'receptionist', 'admin'], AccountSettings)} />
        <Route path="/dashboard/owner"              element={P(['owner'], OwnerDashboard)} />
        <Route path="/dashboard/owner/pets"         element={P(['owner'], OwnerPets)} />
        <Route path="/dashboard/owner/records"      element={P(['owner'], OwnerRecords)} />
        <Route path="/dashboard/owner/vaccines"     element={P(['owner'], OwnerVaccines)} />
        <Route path="/dashboard/owner/appointments" element={P(['owner'], OwnerAppointments)} />
        <Route path="/dashboard/owner/billing"      element={P(['owner'], OwnerBilling)} />

        {/* Vet */}
        <Route path="/dashboard/vet"               element={P(['vet'], VetDashboard)} />
        <Route path="/dashboard/vet/schedule"      element={P(['vet'], VetSchedule)} />
        <Route path="/dashboard/vet/patients"      element={P(['vet'], VetPatients)} />
        <Route path="/dashboard/vet/records"       element={P(['vet'], VetMedicalRecords)} />
        <Route path="/dashboard/vet/prescriptions" element={P(['vet'], VetPrescriptions)} />
        <Route path="/dashboard/vet/lab"           element={P(['vet'], VetLabResults)} />

        {/* Reception */}
        <Route path="/dashboard/reception"              element={P(['receptionist'], ReceptionDashboard)} />
        <Route path="/dashboard/reception/queue"        element={P(['receptionist'], ReceptionQueue)} />
        <Route path="/dashboard/reception/appointments" element={P(['receptionist'], ReceptionAppointments)} />
        <Route path="/dashboard/reception/walkins"      element={P(['receptionist'], ReceptionWalkins)} />
        <Route path="/dashboard/reception/customers"    element={P(['receptionist'], ReceptionCustomers)} />
        <Route path="/dashboard/reception/invoices"     element={P(['receptionist'], ReceptionInvoices)} />

        {/* Admin */}
        <Route path="/dashboard/admin"              element={P(['admin'], AdminDashboard)} />
        <Route path="/dashboard/admin/users"        element={P(['admin'], AdminUsers)} />
        <Route path="/dashboard/admin/vets"         element={P(['admin'], AdminVets)} />
        <Route path="/dashboard/admin/pets"         element={P(['admin'], AdminPets)} />
        <Route path="/dashboard/admin/appointments" element={P(['admin'], AdminAppointments)} />
        <Route path="/dashboard/admin/services"     element={P(['admin'], AdminServices)} />
        <Route path="/dashboard/admin/payments"     element={P(['admin'], AdminPayments)} />
        <Route path="/dashboard/admin/invoices"     element={P(['admin'], AdminInvoices)} />
        <Route path="/dashboard/admin/messages" element={P(['admin'], AdminMessages)} />
        <Route path="/dashboard/admin/doctors" element={P(['admin'], AdminDoctors)} />
        <Route path="/dashboard/admin/hero" element={P(['admin'], AdminHero)} />
        <Route path="/dashboard/admin/blog"         element={P(['admin'], AdminBlog)} />
        <Route path="/dashboard/admin/settings"     element={P(['admin'], AdminSettings)} />

        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollToTop />
        <AppRoutesInner />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background:   'var(--bg-2)',
              border:       '1px solid rgba(201,168,76,0.2)',
              color:        '#e8e4d9',
              fontFamily:   'Outfit, sans-serif',
              fontSize:     '14px',
              borderRadius: '12px',
            },
            success: { iconTheme: { primary: '#C9A84C', secondary: '#000' } },
            error:   { iconTheme: { primary: '#ff4d6d', secondary: '#fff' } },
          }}
        />
      </AppProvider>
    </BrowserRouter>
  )
}
