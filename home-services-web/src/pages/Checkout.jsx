import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
]

export default function Checkout() {
  const { user } = useAuth()
  const { items, updateQuantity, subtotal, clearCart } = useCart()
  const navigate = useNavigate()

  // Address state
  const [addresses, setAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [showNewAddress, setShowNewAddress] = useState(false)
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    address_line: '',
    landmark: '',
    city: '',
    pincode: '',
  })

  // Schedule state
  const today = new Date().toISOString().split('T')[0]
  const [scheduledDate, setScheduledDate] = useState(today)
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0])
  const [notes, setNotes] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    async function loadAddresses() {
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .order('created_at', { ascending: false })

      if (data && data.length > 0) {
        setAddresses(data)
        setSelectedAddressId(data[0].id)
      } else {
        setShowNewAddress(true)
      }
    }
    loadAddresses()
  }, [user])

  async function handleSaveAddress(e) {
    e.preventDefault()
    setError(null)
    const { data, error: addrErr } = await supabase
      .from('addresses')
      .insert({
        user_id: user.id,
        ...newAddress,
      })
      .select()
      .single()

    if (addrErr) {
      setError(addrErr.message)
      return
    }

    setAddresses((prev) => [data, ...prev])
    setSelectedAddressId(data.id)
    setShowNewAddress(false)
    setNewAddress({ label: 'Home', address_line: '', landmark: '', city: '', pincode: '' })
  }

  async function handleConfirmBooking() {
    if (!selectedAddressId) {
      setError('Please select or add a service address first.')
      return
    }

    setSubmitting(true)
    setError(null)

    const bookingCode = `KE-${Date.now().toString().slice(-6)}`
    const startOtp = Math.floor(1000 + Math.random() * 9000).toString()

    // 1. Insert main booking record
    const { data: booking, error: bookingErr } = await supabase
      .from('bookings')
      .insert({
        booking_code: bookingCode,
        customer_id: user.id,
        address_id: selectedAddressId,
        scheduled_date: scheduledDate,
        time_slot: timeSlot,
        start_otp: startOtp,
        subtotal,
        total_amount: subtotal,
        customer_notes: notes || null,
      })
      .select()
      .single()

    if (bookingErr) {
      setError(bookingErr.message)
      setSubmitting(false)
      return
    }

    // 2. Build line-item rows (services + selected addons)
    const lineItems = []
    for (const item of items) {
      lineItems.push({
        booking_id: booking.id,
        service_id: item.service.id,
        addon_id: null,
        item_name: item.service.name,
        unit_price: item.service.base_price,
        quantity: item.quantity,
      })

      for (const addon of item.addons) {
        lineItems.push({
          booking_id: booking.id,
          service_id: item.service.id,
          addon_id: addon.id,
          item_name: `${item.service.name} — ${addon.name}`,
          unit_price: addon.price,
          quantity: item.quantity,
        })
      }
    }

    const { error: itemsErr } = await supabase
      .from('booking_items')
      .insert(lineItems)

    if (itemsErr) {
      setError(itemsErr.message)
      setSubmitting(false)
      return
    }

    clearCart()
    navigate('/my-bookings')
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h2 className="mb-2 text-xl font-bold">Your cart is empty</h2>
        <p className="mb-4 text-sm text-slate-600">
          Browse services and add what you need to schedule a visit.
        </p>
        <Link
          to="/"
          className="inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
        >
          Browse Services
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <h2 className="mb-6 text-2xl font-bold">Checkout</h2>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-5">
        {/* Left Column: Address & Schedule */}
        <div className="space-y-6 md:col-span-3">
          {/* Address Section */}
          <section className="rounded-xl border bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">1. Service Address</h3>
              {!showNewAddress && (
                <button
                  type="button"
                  onClick={() => setShowNewAddress(true)}
                  className="text-xs font-semibold text-slate-900 underline"
                >
                  + Add New Address
                </button>
              )}
            </div>

            {addresses.length > 0 && !showNewAddress && (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${
                      selectedAddressId === addr.id
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1"
                    />
                    <div>
                      <p className="font-medium">{addr.label}</p>
                      <p className="text-slate-600">
                        {addr.address_line}
                        {addr.landmark ? `, Near ${addr.landmark}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        {addr.city} — {addr.pincode}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {showNewAddress && (
              <form onSubmit={handleSaveAddress} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Label (Home / Office)"
                    value={newAddress.label}
                    onChange={(e) =>
                      setNewAddress({ ...newAddress, label: e.target.value })
                    }
                    className="rounded-lg border px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Pincode (6 digits)"
                    value={newAddress.pincode}
                    onChange={(e) =>
                      setNewAddress({ ...newAddress, pincode: e.target.value })
                    }
                    className="rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="House/Flat No., Building, Street"
                  value={newAddress.address_line}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, address_line: e.target.value })
                  }
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Landmark (optional)"
                    value={newAddress.landmark}
                    onChange={(e) =>
                      setNewAddress({ ...newAddress, landmark: e.target.value })
                    }
                    className="rounded-lg border px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={newAddress.city}
                    onChange={(e) =>
                      setNewAddress({ ...newAddress, city: e.target.value })
                    }
                    className="rounded-lg border px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
                  >
                    Save Address
                  </button>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowNewAddress(false)}
                      className="rounded-lg border px-4 py-2 text-sm text-slate-600"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>

          {/* Date & Time Slot Section */}
          <section className="rounded-xl border bg-white p-5 shadow-xs">
            <h3 className="mb-3 font-semibold">2. Date & Time Slot</h3>
            <div className="mb-4">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Select Date
              </label>
              <input
                type="date"
                min={today}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm sm:w-auto"
              />
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    timeSlot === slot
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              placeholder="Any notes for the technician? (e.g., AC brand, floor number, gate code)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </section>
        </div>

        {/* Right Column: Order Summary */}
        <aside className="md:col-span-2">
          <div className="rounded-xl border bg-white p-5 shadow-xs">
            <h3 className="mb-4 font-semibold">Order Summary</h3>
            <div className="space-y-3 border-b pb-4">
              {items.map((item) => (
                <div key={item.cartKey} className="text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{item.service.name}</p>
                      {item.addons.map((a) => (
                        <p key={a.id} className="text-xs text-slate-500">
                          + {a.name} (₹{a.price})
                        </p>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border px-2 py-0.5 text-xs">
                      <button onClick={() => updateQuantity(item.cartKey, -1)}>
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.cartKey, 1)}>
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="my-4 flex items-center justify-between text-base font-bold">
              <span>Total Payable</span>
              <span>₹{subtotal}</span>
            </div>
            <p className="mb-4 text-xs text-slate-500">
              Payment method: <strong>Pay After Service (UPI / Cash)</strong>. For
              inspection-quote services, the final bill is confirmed on site.
            </p>

            <button
              onClick={handleConfirmBooking}
              disabled={submitting}
              className="w-full rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </aside>
      </div>
    </main>
  )
}