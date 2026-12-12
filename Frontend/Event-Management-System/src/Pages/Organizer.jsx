import React, { useState, useEffect } from 'react'
import { useBookingsState, updateBookingStatus } from '../utils/bookingStore'
import {
  useEventsState,
  createBackendEvent,
  deleteBackendEvent,
} from '../data/eventsData'
import { useAuth } from '../context/AuthContext'
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Hourglass,
  Ticket,
  DollarSign,
  User,
  Calendar,
  Sparkles,
  Search,
  Plus,
  X,
  MapPin,
  Clock,
  Tag,
  Image as ImageIcon,
  Check,
  Trash2,
  Users,
  CalendarDays,
  FileText,
} from 'lucide-react'

const Organizer = () => {
  const { user, token, API_URL } = useAuth()
  const events = useEventsState()
  const localBookings = useBookingsState()
  const [dbBookings, setDbBookings] = useState([])
  const [loadedToken, setLoadedToken] = useState(null)

  const [activeSection, setActiveSection] = useState('events') // 'events' | 'bookings'
  const [filterStatus, setFilterStatus] = useState('All') // 'All' | 'Pending' | 'Approved' | 'Rejected'
  const [searchQuery, setSearchQuery] = useState('')
  const [actionToast, setActionToast] = useState(null)

  // Add Event Modal State
  const [isAddEventModalOpen, setIsAddEventModalOpen] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishError, setPublishError] = useState('')
  const [eventTitle, setEventTitle] = useState('')
  const [eventCategory, setEventCategory] = useState('Music')
  const [eventDate, setEventDate] = useState('')
  const [eventTime, setEventTime] = useState('')
  const [eventLocation, setEventLocation] = useState('')
  const [eventPrice, setEventPrice] = useState('')
  const [eventSeats, setEventSeats] = useState('100')
  const [eventOrganizer, setEventOrganizer] = useState('')
  const [eventDescription, setEventDescription] = useState('')
  const [eventImage, setEventImage] = useState('')

  const defaultImagePlaceholders = [
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80',
  ]

  const showToast = (type, message) => {
    setActionToast({ type, message })
    setTimeout(() => setActionToast(null), 4000)
  }

  const fetchBackendBookings = () => {
    if (!token) return
    fetch(`${API_URL}/bookings`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load bookings'))))
      .then((data) => {
        if (Array.isArray(data)) {
          setDbBookings(
            data.map((b) => ({
              id: b.ticketId || b._id,
              _id: b._id,
              eventId: b.eventId,
              eventTitle: b.eventTitle,
              eventDate: b.eventDate,
              eventTime: b.eventTime,
              eventLocation: b.eventLocation,
              eventImage: b.eventImage,
              userName: b.userName || b.user?.name || 'Attendee',
              userEmail: b.userEmail || b.user?.email || 'N/A',
              seats: b.seats,
              unitPrice: b.unitPrice,
              totalPrice: b.totalPrice,
              status: b.status,
              bookedAt: b.bookedAt,
            }))
          )
          setLoadedToken(token)
        }
      })
      .catch((err) => console.log('Organizer fetch bookings error:', err))
  }

  useEffect(() => {
    fetchBackendBookings()
  }, [token, API_URL])

  const bookings = token && loadedToken === token ? dbBookings : localBookings

  const pendingList = bookings.filter((b) => b.status === 'Pending')
  const approvedList = bookings.filter((b) => b.status === 'Approved' || b.status === 'Confirmed')
  const rejectedList = bookings.filter((b) => b.status === 'Rejected')
  const totalRevenue = approvedList.reduce((sum, b) => sum + (b.totalPrice || 0), 0)

  const myEvents = events.filter(
    (ev) => ev.organizerId && user?._id && String(ev.organizerId) === String(user._id)
  )

  const handleOpenAddModal = () => {
    setEventOrganizer(user?.name || '')
    setPublishError('')
    setIsAddEventModalOpen(true)
  }

  const handleUpdateStatus = async (booking, nextStatus) => {
    const targetId = booking._id || booking.id
    if (token) {
      try {
        const res = await fetch(`${API_URL}/bookings/${targetId}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        })
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          showToast('error', errData.message || `Failed to update booking ${booking.id}`)
          return
        }
        fetchBackendBookings()
      } catch (err) {
        console.error('Status update error:', err)
        showToast('error', 'Network error while updating booking status')
        return
      }
    }
    updateBookingStatus(booking.id, nextStatus)
    showToast(
      nextStatus === 'Approved' ? 'approved' : 'error',
      `${nextStatus === 'Approved' ? 'Approved' : 'Rejected'} ticket ${booking.id} for ${booking.eventTitle}`
    )
  }

  const handleCreateEvent = async (e) => {
    e.preventDefault()
    if (!eventTitle.trim() || !eventLocation.trim()) return

    setIsPublishing(true)
    setPublishError('')

    const chosenImage =
      eventImage.trim() ||
      defaultImagePlaceholders[Math.floor(Math.random() * defaultImagePlaceholders.length)]

    const eventPayload = {
      title: eventTitle.trim(),
      category: eventCategory,
      date: eventDate.trim() || 'SAT, DEC 12',
      time: eventTime.trim() || '7:00 PM',
      location: eventLocation.trim(),
      price: eventPrice === '' || Number(eventPrice) < 0 ? 0 : Number(eventPrice),
      availableSeats: eventSeats === '' || Number(eventSeats) < 1 ? 100 : Number(eventSeats),
      organizer: eventOrganizer.trim() || user?.name || 'Event Organizer',
      description: eventDescription.trim(),
      image: chosenImage,
    }

    const res = await createBackendEvent(eventPayload, token)
    setIsPublishing(false)

    if (!res.success) {
      setPublishError(res.message || 'Could not publish event. Please try again.')
      return
    }

    showToast('approved', `New event "${eventTitle.trim()}" published and saved to MongoDB!`)

    // Reset Form & Close Modal
    setEventTitle('')
    setEventCategory('Music')
    setEventDate('')
    setEventTime('')
    setEventLocation('')
    setEventPrice('')
    setEventSeats('100')
    setEventOrganizer('')
    setEventDescription('')
    setEventImage('')
    setIsAddEventModalOpen(false)
    setActiveSection('events')
  }

  const handleDeleteEvent = async (ev) => {
    if (!token) return
    const res = await deleteBackendEvent(ev.id, token)
    if (res.success) {
      showToast('approved', `Removed event "${ev.title}" from catalog.`)
    } else {
      showToast('error', res.message || 'Could not delete event.')
    }
  }

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = filterStatus === 'All' || b.status === filterStatus
    const matchesSearch =
      (b.userName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.userEmail || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.eventTitle || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.id || '').toLowerCase().includes(searchQuery.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const filteredEvents = events.filter((ev) => {
    const q = searchQuery.toLowerCase()
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.location.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q) ||
      ev.organizer.toLowerCase().includes(q)
    )
  })

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* Header Banner */}
      <div className="bg-[#141824] rounded-3xl p-8 sm:p-12 text-white mb-8 relative overflow-hidden shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#f05335] mb-3">
              <ShieldCheck size={18} />
              <span>Organizer Management Portal</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight mb-4 leading-tight">
              Organizer Dashboard
            </h1>
            <p className="text-gray-300 text-base sm:text-lg leading-relaxed">
              Publish live events, manage your event catalog, and review or approve attendee ticket bookings in real-time.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-6 py-4 rounded-2xl bg-[#f05335] hover:bg-[#d94429] text-white font-extrabold text-sm sm:text-base transition-all shadow-lg active:scale-95 cursor-pointer flex items-center gap-2.5 self-start lg:self-center shrink-0"
          >
            <Plus size={20} />
            <span>Add New Event</span>
          </button>
        </div>

        <div className="absolute -right-16 -bottom-16 w-80 h-80 rounded-full bg-[#f05335]/20 blur-3xl pointer-events-none" />
      </div>

      {/* Toast Notification */}
      {actionToast && (
        <div
          className={`mb-6 p-4 rounded-2xl flex items-center justify-between font-bold text-sm shadow-md transition-all ${
            actionToast.type === 'approved'
              ? 'bg-emerald-500 text-white'
              : 'bg-rose-500 text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionToast.type === 'approved' ? <Check size={18} /> : <X size={18} />}
            <span>{actionToast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="cursor-pointer opacity-80 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Analytics Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#f05335]/10 text-[#f05335] border border-[#f05335]/20 flex items-center justify-center font-bold">
            <CalendarDays size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase">Live Events</p>
            <p className="text-2xl font-black text-gray-900">
              {events.length}{' '}
              {myEvents.length > 0 && (
                <span className="text-xs font-bold text-[#f05335]">({myEvents.length} yours)</span>
              )}
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center font-bold">
            <Hourglass size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase">Pending Approvals</p>
            <p className="text-2xl font-black text-gray-900">{pendingList.length}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 border border-blue-200 flex items-center justify-center font-bold">
            <Ticket size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase">Total Bookings</p>
            <p className="text-2xl font-black text-gray-900">{bookings.length}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center font-bold">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase">Approved Sales</p>
            <p className="text-2xl font-black text-gray-900">Rs. {totalRevenue}</p>
          </div>
        </div>
      </div>

      {/* Section Tabs + Search */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 mb-8 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveSection('events')
              setSearchQuery('')
            }}
            className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
              activeSection === 'events'
                ? 'bg-[#141824] text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <CalendarDays size={16} />
            <span>Published Events ({events.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection('bookings')
              setSearchQuery('')
            }}
            className={`px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
              activeSection === 'bookings'
                ? 'bg-[#141824] text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Ticket size={16} />
            <span>Booking Approvals ({pendingList.length} Pending)</span>
          </button>
        </div>

        <div className="relative min-w-[260px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeSection === 'events'
                ? 'Search events by title, venue, category...'
                : 'Search by buyer name, email or ticket ID...'
            }
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
          />
        </div>
      </div>

      {/* SECTION 1: PUBLISHED EVENTS */}
      {activeSection === 'events' && (
        <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                <CalendarDays size={22} className="text-[#f05335]" />
                <span>Manage Published Events</span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                All published events are immediately live for attendees on Discover and Events pages.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-5 py-2.5 rounded-2xl bg-[#f05335] hover:bg-[#d94429] text-white font-extrabold text-sm transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2 self-start sm:self-auto shrink-0"
            >
              <Plus size={18} />
              <span>Add New Event</span>
            </button>
          </div>

          {filteredEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((ev) => {
                const isOwner =
                  ev.organizerId && user?._id && String(ev.organizerId) === String(user._id)
                const canDelete = isOwner || user?.role === 'admin'
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-gray-200 overflow-hidden bg-gray-50/60 flex flex-col justify-between hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="relative aspect-[16/9] bg-gray-200">
                        <img
                          src={ev.image}
                          alt={ev.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-white/95 text-[#141824] shadow-xs">
                            {ev.category}
                          </span>
                          {isOwner && (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-emerald-500 text-white shadow-xs">
                              Your Event
                            </span>
                          )}
                        </div>
                        <div className="absolute bottom-3 right-3 bg-[#141824]/90 text-white px-3 py-1 rounded-xl text-xs font-extrabold">
                          {ev.price === 0 ? 'FREE' : `Rs. ${ev.price}`}
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="text-xs font-bold text-[#f05335] uppercase mb-1 flex items-center gap-1.5">
                          <Calendar size={13} />
                          <span>
                            {ev.date} • {ev.time}
                          </span>
                        </div>
                        <h3 className="text-lg font-black text-gray-900 mb-2 line-clamp-2">
                          {ev.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-2">
                          <MapPin size={14} className="text-gray-400 shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </div>
                        {ev.description && (
                          <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 py-3.5 bg-white border-t border-gray-200/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3 text-gray-600 font-semibold">
                        <span className="flex items-center gap-1">
                          <Users size={14} className="text-gray-400" />
                          {ev.availableSeats || 100} seats
                        </span>
                        <span className="text-gray-400">•</span>
                        <span className="truncate max-w-[120px]">{ev.organizer}</span>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev)}
                          title="Delete Event"
                          className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="p-12 text-center text-gray-500 font-medium">
              No events found matching your search. Click &ldquo;Add New Event&rdquo; to publish one.
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: TICKET BOOKING APPROVAL QUEUE */}
      {activeSection === 'bookings' && (
        <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <Ticket size={22} className="text-[#f05335]" />
              <span>Ticket Booking Approval Queue</span>
            </h2>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {['All', 'Pending', 'Approved', 'Rejected'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterStatus(status)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                    filterStatus === status
                      ? 'bg-[#141824] text-white border-[#141824]'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {status === 'Pending' && `Pending (${pendingList.length})`}
                  {status === 'Approved' && `Approved (${approvedList.length})`}
                  {status === 'Rejected' && `Rejected (${rejectedList.length})`}
                  {status === 'All' && `All (${bookings.length})`}
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length > 0 ? (
            <div className="space-y-4">
              {filteredBookings.map((b) => (
                <div
                  key={b.id}
                  className="bg-gray-50 hover:bg-gray-100/70 p-5 rounded-2xl border border-gray-200/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Event & Buyer Info */}
                  <div className="flex items-start gap-4">
                    <img
                      src={b.eventImage}
                      alt={b.eventTitle}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 hidden sm:block"
                    />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-extrabold text-[#f05335] bg-[#f05335]/10 px-2.5 py-0.5 rounded-md">
                          {b.id}
                        </span>
                        <span className="text-xs text-gray-400 font-semibold">
                          {b.bookedAt ? new Date(b.bookedAt).toLocaleDateString() : ''}
                        </span>
                      </div>

                      <h4 className="text-base font-black text-gray-900">{b.eventTitle}</h4>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 mt-1">
                        <span className="flex items-center gap-1 font-semibold text-gray-800">
                          <User size={13} className="text-gray-400" />
                          {b.userName} ({b.userEmail})
                        </span>
                        <span className="font-bold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-200">
                          {b.seats} {b.seats === 1 ? 'Seat' : 'Seats'}
                        </span>
                        <span className="font-extrabold text-gray-900">
                          Total: {b.totalPrice === 0 ? 'FREE' : `Rs. ${b.totalPrice}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Status & Action Buttons */}
                  <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-gray-200">
                    {b.status === 'Pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(b, 'Rejected')}
                          className="px-4 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <XCircle size={15} /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(b, 'Approved')}
                          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                        >
                          <CheckCircle2 size={15} /> Approve
                        </button>
                      </div>
                    )}

                    {(b.status === 'Approved' || b.status === 'Confirmed') && (
                      <div className="flex items-center gap-3">
                        <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 size={14} /> Approved
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(b, 'Rejected')}
                          className="text-xs text-gray-400 hover:text-rose-600 underline font-medium cursor-pointer"
                        >
                          Revoke
                        </button>
                      </div>
                    )}

                    {b.status === 'Rejected' && (
                      <div className="flex items-center gap-3">
                        <span className="bg-rose-100 text-rose-800 text-xs font-black px-3 py-1.5 rounded-full flex items-center gap-1">
                          <XCircle size={14} /> Rejected
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(b, 'Approved')}
                          className="text-xs text-gray-400 hover:text-emerald-600 underline font-medium cursor-pointer"
                        >
                          Re-Approve
                        </button>
                      </div>
                    )}

                    {b.status === 'Cancelled' && (
                      <span className="bg-gray-200 text-gray-700 text-xs font-black px-3 py-1.5 rounded-full">
                        Cancelled
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-gray-500 font-medium">
              No ticket requests matching your current filter.
            </div>
          )}
        </div>
      )}

      {/* ADD EVENT MODAL */}
      {isAddEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 relative shadow-2xl animate-in fade-in zoom-in duration-200 my-8 max-h-[92vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsAddEventModalOpen(false)}
              className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 bg-gray-100 rounded-full cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f05335] mb-1">
              <Sparkles size={16} />
              <span>Organizer Tools</span>
            </div>
            <h3 className="text-2xl font-black text-gray-900 mb-1">
              Create &amp; Publish New Event
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              Fill in the details below to publish a live event to MongoDB for attendees.
            </p>

            {publishError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold">
                {publishError}
              </div>
            )}

            <form onSubmit={handleCreateEvent} className="space-y-4">
              {/* Event Title */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Neon Horizon EDM Music Fest"
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                />
              </div>

              {/* Grid: Category, Price & Seats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                    Category *
                  </label>
                  <div className="relative">
                    <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <select
                      value={eventCategory}
                      onChange={(e) => setEventCategory(e.target.value)}
                      className="w-full pl-10 pr-3 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                    >
                      <option value="Music">Music</option>
                      <option value="Tech">Tech</option>
                      <option value="Food & Drink">Food &amp; Drink</option>
                      <option value="Sports">Sports</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                    Price (Rs.) *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={eventPrice}
                      onChange={(e) => setEventPrice(e.target.value)}
                      placeholder="0 for Free"
                      className="w-full pl-10 pr-3 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                    Total Seats *
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={eventSeats}
                      onChange={(e) => setEventSeats(e.target.value)}
                      placeholder="100"
                      className="w-full pl-10 pr-3 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                    />
                  </div>
                </div>
              </div>

              {/* Grid: Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                    Date (e.g. SAT, DEC 12)
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="text"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="e.g. SAT, DEC 12"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                    Time (e.g. 7:00 PM)
                  </label>
                  <div className="relative">
                    <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="text"
                      value={eventTime}
                      onChange={(e) => setEventTime(e.target.value)}
                      placeholder="e.g. 7:00 PM"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                    />
                  </div>
                </div>
              </div>

              {/* Location & Venue */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  Venue &amp; Location *
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    required
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="e.g. Skyline Arena, Central City"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                  />
                </div>
              </div>

              {/* Organizer Name */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  Organizer / Host Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    required
                    value={eventOrganizer}
                    onChange={(e) => setEventOrganizer(e.target.value)}
                    placeholder="e.g. Apex Productions"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  Description (Optional)
                </label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-3.5 text-gray-400" size={16} />
                  <textarea
                    rows={2}
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="Brief overview of what attendees can expect..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                  />
                </div>
              </div>

              {/* Cover Image URL */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-700 mb-1.5">
                  Cover Image URL (Optional)
                </label>
                <div className="relative">
                  <ImageIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="url"
                    value={eventImage}
                    onChange={(e) => setEventImage(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#f05335]"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Leave empty to automatically use a curated high-res event poster.
                </p>
              </div>

              {/* Footer Modal Buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddEventModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPublishing}
                  className="px-6 py-2.5 rounded-xl bg-[#f05335] hover:bg-[#d94429] text-white font-extrabold text-sm transition-all cursor-pointer shadow-md flex items-center gap-2 disabled:opacity-60"
                >
                  <Plus size={16} />
                  <span>{isPublishing ? 'Publishing...' : 'Publish Event'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Organizer
