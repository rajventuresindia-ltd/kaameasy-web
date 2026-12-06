import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AdminDashboard() {
  const [tab, setTab] = useState('bookings')
  const [bookings, setBookings] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function loadAdminData() {
    setLoading(true)
    setError(null)

    const [bookingsRes, profilesRes] = await Promise.all([
      supabase
        .from('bookings')
        .select(
          '*, customer:profiles!customer_id(full_name, phone), technician:profiles!technician_id(id, full_name), addresses(*), booking_items(*)'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
    ])

    if (bookingsRes.error) setError(bookingsRes.error.message)
    else setBookings(bookingsRes.data || [])

    if (profilesRes.error) setError(profilesRes.error.message)
    else setProfiles(profilesRes.data || [])

    setLoading(false)
  }

  useEffect(() => {
    loadAdminData()
  }, [])

  // Include admins in assignable list so you can test the Partner Portal easily
  const technicians = profiles.filter(
    (p) => p.role === 'technician' || p.role === 'admin'
  )

  async function handleAssignTechnician(bookingId, technicianId) {
    if (!technicianId) return
    setError(null)

    const { error: updateErr } = await supabase
      .from('bookings')
      .update({
        technician_id: technicianId,
        status: 'assigned',
      })
      .eq('id', bookingId)

    if (updateErr) setError(updateErr.message)
    else loadAdminData()
  }

  async function handleRoleChange(profileId, newRole) {
    setError(null)

    const { error: roleErr } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', profileId)

    if (roleErr) {
      setError(roleErr.message)
      return
    }

    // Ensure a row exists in technician_profiles when promoted to technician
    if (newRole === 'technician') {
      await supabase
        .from('technician_profiles')
        .upsert({ user_id: profileId, is_verified: true })
    }

    loadAdminData()
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Admin Dashboard</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('bookings')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === 'bookings'
                ? 'bg-slate-900 text-white'
                : 'border bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Bookings ({bookings.length})
          </button>
          <button
            onClick={() => setTab('users')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              tab === 'users'
                ? 'bg-slate-900 text-white'
                : 'border bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Users & Roles ({profiles.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading admin data...</p>
      ) : tab === 'bookings' ? (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    #{b.booking_code} • {b.scheduled_date} ({b.time_slot})
                  </p>
                  <p className="mt-0.5 font-semibold">
                    {b.customer?.full_name || 'Customer'}{' '}
                    <span className="text-sm font-normal text-slate-500">
                      ({b.customer?.phone || 'No phone'})
                    </span>
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase text-slate-700">
                  {b.status.replace('_', ' ')}
                </span>
              </div>

              <div className="my-3 space-y-1 text-sm text-slate-700">
                {b.booking_items?.map((item) => (
                  <p key={item.id}>
                    • {item.item_name} × {item.quantity} (₹
                    {Number(item.unit_price) * item.quantity})
                  </p>
                ))}
                {b.addresses && (
                  <p className="pt-1 text-xs text-slate-500">
                    <strong>Address:</strong> {b.addresses.address_line},{' '}
                    {b.addresses.city} — {b.addresses.pincode}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <p className="text-sm font-bold">
                  Total: ₹{b.quote_amount ?? b.total_amount}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    ({b.payment_status.replaceAll('_', ' ')})
                  </span>
                </p>

                {b.status !== 'completed' && b.status !== 'cancelled' && (
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-slate-600">
                      Assign Technician:
                    </label>
                    <select
                      value={b.technician_id || ''}
                      onChange={(e) =>
                        handleAssignTechnician(b.id, e.target.value)
                      }
                      className="rounded-lg border px-3 py-1.5 text-sm"
                    >
                      <option value="">-- Select --</option>
                      {technicians.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          {tech.full_name} ({tech.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium">{p.full_name}</td>
                  <td className="px-4 py-3 text-slate-600">{p.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={p.role}
                      onChange={(e) => handleRoleChange(p.id, e.target.value)}
                      className="rounded-lg border px-2.5 py-1 text-xs font-medium"
                    >
                      <option value="customer">customer</option>
                      <option value="technician">technician</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}