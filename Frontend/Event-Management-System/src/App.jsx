import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthModal from './Components/AuthModal'
import Navbar from './Components/Navbar'
import Footer from './Components/Footer'
import Hero from './Components/Hero'
import UpcomingEvents from './Components/UpcomingEvents'
import HowItWorks from './Components/HowItWorks'
import WhyChooseUs from './Components/WhyChooseUs'
import OrganizerCTA from './Components/OrganizerCTA'
import Event from './Pages/Event'
import MyTicket from './Pages/MyTicket'
import Organizer from './Pages/Organizer'
import { Lock, ShieldCheck, Ticket } from 'lucide-react'

const DiscoverPage = () => {
  const { user } = useAuth()
  const isAttendee = user?.role === 'user'

  return (
    <div className="space-y-6">
      <Hero />
      <HowItWorks />
      <UpcomingEvents />
      <WhyChooseUs />
      {!isAttendee && <OrganizerCTA />}
    </div>
  )
}

const AuthGateCard = ({ title, subtitle, icon: Icon, mode = 'login' }) => {
  const { openAuthModal } = useAuth()
  return (
    <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 sm:p-10 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#141824] text-white flex items-center justify-center mb-4 shadow-sm">
          <Icon size={26} />
        </div>
        <h2 className="text-2xl font-black text-[#141824] uppercase tracking-tight mb-2">
          {title}
        </h2>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">{subtitle}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal(mode)}
            className="px-6 py-3 rounded-2xl bg-[#f05335] hover:bg-[#d94429] text-white font-bold text-sm transition-all shadow-sm cursor-pointer inline-flex items-center gap-2"
          >
            <Lock size={16} />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="px-6 py-3 rounded-2xl bg-[#141824] hover:bg-black text-white font-bold text-sm transition-all shadow-sm cursor-pointer"
          >
            Create Account
          </button>
        </div>
      </div>
    </div>
  )
}

const AttendeeRoute = ({ children }) => {
  const { user } = useAuth()
  if (!user) {
    return (
      <AuthGateCard
        title="Sign In to View My Tickets"
        subtitle="Log in with your attendee account to book passes, view QR tickets, and track your approval status."
        icon={Ticket}
      />
    )
  }
  if (user.role === 'organizer' || user.role === 'admin') {
    return <Navigate to="/organizer" replace />
  }
  return children
}

const OrganizerRoute = ({ children }) => {
  const { user } = useAuth()
  if (!user) {
    return (
      <AuthGateCard
        title="Organizer Sign-In Required"
        subtitle="Sign in with an Organizer account to publish events, manage listings, and approve or decline attendee ticket requests."
        icon={ShieldCheck}
      />
    )
  }
  if (user.role !== 'organizer' && user.role !== 'admin') {
    return <Navigate to="/tickets" replace />
  }
  return children
}

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col justify-between bg-[#f8f9fa] font-sans antialiased text-gray-900">
          <div>
            <Navbar />
            <AuthModal />
            <main>
              <Routes>
                <Route path="/" element={<DiscoverPage />} />
                <Route path="/discover" element={<DiscoverPage />} />
                <Route path="/event" element={<Event />} />
                <Route
                  path="/tickets"
                  element={
                    <AttendeeRoute>
                      <MyTicket />
                    </AttendeeRoute>
                  }
                />
                <Route
                  path="/organizer"
                  element={
                    <OrganizerRoute>
                      <Organizer />
                    </OrganizerRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
