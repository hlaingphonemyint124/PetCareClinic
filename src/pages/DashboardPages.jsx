/**
 * DashboardPages.jsx — barrel re-export
 */
export { VetDashboard, VetSchedule, VetPatients, VetMedicalRecords, VetPrescriptions, VetLabResults } from './vet/VetPanel'
export { ReceptionDashboard, ReceptionQueue, ReceptionAppointments, ReceptionWalkins, ReceptionCustomers, ReceptionInvoices } from './reception/ReceptionPanel'
export { AdminDashboard }                                                                               from './admin'
export { AdminServices, AdminSettings, AdminBlog }                                                     from './admin'

export { AdminHero } from './admin/AdminHero'
export { AdminMessages } from './admin/AdminInbox'
export { AdminDoctors } from './admin/AdminDoctors'
export { AdminUsers, AdminVets, AdminPets, AdminAppointments, AdminPayments, AdminInvoices } from './admin/AdminRecords'
export { AccountSettings } from './_shared/AccountSettings'
