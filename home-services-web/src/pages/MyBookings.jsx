import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  inspection_done: 'bg-purple-50 text-purple-700 border-purple-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
}

const STATUS_LABELS = {
  pending: 'Pending Assignment',
  assigned: 'Technician Assigned',
  inspection_done: 'Quote Ready',
  in_progress: 'Work In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export default function MyBookings() {
  const { user } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [cancellingId, setCancellingId] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return

    async function fetchBookings() {
      setLoading(true)
      setError(null)

      const { data, error: fetchErr } = await supabase
        .from('bookings')
        .select('*, addresses(*), booking_items(*)')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })

      if (fetchErr) setError(fetchErr.message)
      else setBookings(data || [])

      setLoading(false)
    }

    fetchBookings()
  }, [user])

  async function handleCancel(bookingId) {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this booking?'
    )
    if (!confirmed) return

    setCancellingId(bookingId)
    setError(null)

    const { error: updateErr } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', bookingId)

    if (updateErr) {
      setError(updateErr.message)
    } else {
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, status: 'cancelled' } : b
        )
      )
    }

    setCancellingId(null)
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
        <p className="text-sm text-slate-500">Loading your bookings...</p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold">My Bookings</h2>
        <Link
          to="/"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          + Book Another Service
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center shadow-xs">
          <p className="mb-2 font-semibold text-slate-800">No bookings yet</p>
          <p className="mb-4 text-sm text-slate-500">
            Book your first home service to track visits and arrival OTPs here.
          </p>
          <Link
            to="/"
            className="inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
          >
            Browse Services
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const showOtp = ['pending', 'assigned', 'inspection_done'].includes(
              booking.status
            )

            return (
              <div
                key={booking.id}
                className="rounded-xl border bg-white p-5 shadow-xs"
              >
                {/* Top Row: Code, Date/Slot, Status */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Booking #{booking.booking_code}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">
                      {booking.scheduled_date} • {booking.time_slot}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      STATUS_STYLES[booking.status] || STATUS_STYLES.pending
                    }`}
                  >
                    {STATUS_LABELS[booking.status] || booking.status}
                  </span>
                </div>

                {/* Middle Row: Line Items & Arrival OTP */}
                <div className="grid gap-4 py-4 sm:grid-cols-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Services Booked
                    </p>
                    {booking.booking_items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-sm text-slate-700"
                      >
                        <span>
                          {item.item_name} × {item.quantity}
                        </span>
                        <span className="font-medium">
                          ₹{Number(item.unit_price) * item.quantity}
                        </span>
                      </div>
                    ))}

                    {booking.addresses && (
                      <p className="pt-2 text-xs text-slate-500">
                        <strong>Address ({booking.addresses.label}):</strong>{' '}
                        {booking.addresses.address_line},{' '}
                        {booking.addresses.city} — {booking.addresses.pincode}
                      </p>
                    )}

                    {booking.customer_notes && (
                      <p className="text-xs text-slate-500">
                        <strong>Notes:</strong> {booking.customer_notes}
                      </p>
                    )}
                  </div>

                  {/* Arrival OTP Box */}
                  {showOtp && booking.start_otp && (
                    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-center">
                      <span className="text-xs font-medium text-slate-500">
                        Arrival OTP
                      </span>
                      <span className="mt-1 font-mono text-2xl font-bold tracking-widest text-slate-900">
                        {booking.start_otp}
                      </span>
                      <span className="mt-1 text-[11px] text-slate-500">
                        Share with technician on arrival
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom Row: Total, Quote & Cancel Button */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <div className="text-sm">
                    <span className="text-slate-500">Total Payable: </span>
                    <span className="text-base font-bold text-slate-900">
                      ₹{booking.quote_amount ?? booking.total_amount}
                    </span>
                    {booking.quote_amount && (
                      <span className="ml-2 text-xs font-medium text-purple-700">
                        (Updated after inspection)
                      </span>
                    )}
                    <span className="ml-2 text-xs text-slate-500">
                      • Pay After Service
                    </span>
                  </div>

                  {booking.status === 'pending' && (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      disabled={cancellingId === booking.id}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {cancellingId === booking.id
                        ? 'Cancelling...'
                        : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}