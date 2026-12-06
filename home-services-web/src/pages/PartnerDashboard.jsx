import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function PartnerDashboard() {
  const { user } = useAuth()
  const [jobs, setJobs] = useState([])
  const [otpInputs, setOtpInputs] = useState({})
  const [quoteInputs, setQuoteInputs] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function fetchAssignedJobs() {
    if (!user) return
    setLoading(true)
    setError(null)

    const { data, error: fetchErr } = await supabase
      .from('bookings')
      .select(
        '*, customer:profiles!customer_id(full_name, phone), addresses(*), booking_items(*)'
      )
      .eq('technician_id', user.id)
      .order('scheduled_date', { ascending: true })

    if (fetchErr) setError(fetchErr.message)
    else setJobs(data || [])

    setLoading(false)
  }

  useEffect(() => {
    fetchAssignedJobs()
  }, [user])

  async function handleSubmitQuote(job) {
    const amount = Number(quoteInputs[job.id])
    if (!amount || amount <= 0) {
      setError('Enter a valid quote amount.')
      return
    }
    setError(null)

    const { error: updateErr } = await supabase
      .from('bookings')
      .update({
        quote_amount: amount,
        total_amount: amount,
        status: 'inspection_done',
      })
      .eq('id', job.id)

    if (updateErr) setError(updateErr.message)
    else fetchAssignedJobs()
  }

  async function handleVerifyOtpAndStart(job) {
    const enteredOtp = (otpInputs[job.id] || '').trim()
    if (enteredOtp !== job.start_otp) {
      setError(`Incorrect OTP for booking #${job.booking_code}. Please ask the customer again.`)
      return
    }
    setError(null)

    const { error: updateErr } = await supabase
      .from('bookings')
      .update({ status: 'in_progress' })
      .eq('id', job.id)

    if (updateErr) setError(updateErr.message)
    else fetchAssignedJobs()
  }

  async function handleCompleteJob(jobId) {
    setError(null)

    const { error: updateErr } = await supabase
      .from('bookings')
      .update({
        status: 'completed',
        payment_status: 'paid_cash_upi',
      })
      .eq('id', jobId)

    if (updateErr) setError(updateErr.message)
    else fetchAssignedJobs()
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
        <p className="text-sm text-slate-500">Loading assigned jobs...</p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <h2 className="mb-6 text-2xl font-bold">Partner Portal — Assigned Jobs</h2>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center shadow-xs">
          <p className="font-semibold text-slate-800">No jobs assigned yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Assigned visits will appear here with customer address and job details.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-xl border bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    #{job.booking_code} • {job.scheduled_date} ({job.time_slot})
                  </p>
                  <p className="mt-0.5 font-semibold">
                    {job.customer?.full_name || 'Customer'}{' '}
                    {job.customer?.phone && (
                      <a
                        href={`tel:${job.customer.phone}`}
                        className="ml-2 text-sm font-medium text-indigo-600 underline"
                      >
                        {job.customer.phone}
                      </a>
                    )}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase text-indigo-700">
                  {job.status.replace('_', ' ')}
                </span>
              </div>

              <div className="my-3 space-y-1 text-sm text-slate-700">
                {job.booking_items?.map((item) => (
                  <p key={item.id}>
                    • {item.item_name} × {item.quantity}
                  </p>
                ))}
                {job.addresses && (
                  <p className="pt-1 text-xs text-slate-600">
                    <strong>Location:</strong> {job.addresses.address_line}
                    {job.addresses.landmark ? `, Near ${job.addresses.landmark}` : ''}
                    , {job.addresses.city} — {job.addresses.pincode}
                  </p>
                )}
                {job.customer_notes && (
                  <p className="text-xs text-slate-500">
                    <strong>Customer Notes:</strong> {job.customer_notes}
                  </p>
                )}
              </div>

              {/* Action Controls by Status */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <p className="text-sm font-bold">
                  Collectable: ₹{job.quote_amount ?? job.total_amount}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Optional Quote Update for Inspection Jobs */}
                  {job.status === 'assigned' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        placeholder="Final quote ₹"
                        value={quoteInputs[job.id] || ''}
                        onChange={(e) =>
                          setQuoteInputs({ ...quoteInputs, [job.id]: e.target.value })
                        }
                        className="w-32 rounded-lg border px-2.5 py-1.5 text-xs"
                      />
                      <button
                        onClick={() => handleSubmitQuote(job)}
                        className="rounded-lg border border-purple-600 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-50"
                      >
                        Save Quote
                      </button>
                    </div>
                  )}

                  {/* OTP Verification to Start Work */}
                  {['assigned', 'inspection_done'].includes(job.status) && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="4-digit OTP"
                        value={otpInputs[job.id] || ''}
                        onChange={(e) =>
                          setOtpInputs({ ...otpInputs, [job.id]: e.target.value })
                        }
                        className="w-28 rounded-lg border px-2.5 py-1.5 font-mono text-xs tracking-widest"
                      />
                      <button
                        onClick={() => handleVerifyOtpAndStart(job)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Verify OTP & Start
                      </button>
                    </div>
                  )}

                  {/* Mark Complete */}
                  {job.status === 'in_progress' && (
                    <button
                      onClick={() => handleCompleteJob(job.id)}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark Completed & Paid (Cash/UPI)
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}