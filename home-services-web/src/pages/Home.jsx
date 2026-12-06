import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useCart } from '../context/CartContext'

export default function Home() {
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [services, setServices] = useState([])
  const [selectedAddonsMap, setSelectedAddonsMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const { addToCart, totalItems, subtotal } = useCart()

  useEffect(() => {
    async function fetchCatalog() {
      setLoading(true)
      const { data: catData, error: catError } = await supabase
        .from('service_categories')
        .select('*')
        .order('sort_order', { ascending: true })

      if (catError) {
        setError(catError.message)
        setLoading(false)
        return
      }

      setCategories(catData || [])
      if (catData?.length > 0) setSelectedCategory(catData[0].id)

      // Fetch services together with their active addons
      const { data: srvData, error: srvError } = await supabase
        .from('services')
        .select('*, service_addons(*)')
        .order('base_price', { ascending: true })

      if (srvError) setError(srvError.message)
      else setServices(srvData || [])

      setLoading(false)
    }

    fetchCatalog()
  }, [])

  function toggleAddon(serviceId, addon) {
    setSelectedAddonsMap((prev) => {
      const current = prev[serviceId] || []
      const exists = current.some((a) => a.id === addon.id)
      const updated = exists
        ? current.filter((a) => a.id !== addon.id)
        : [...current, addon]
      return { ...prev, [serviceId]: updated }
    })
  }

  function handleAdd(service) {
    const chosenAddons = selectedAddonsMap[service.id] || []
    addToCart(service, chosenAddons)
    // Reset checkboxes for this card after adding
    setSelectedAddonsMap((prev) => ({ ...prev, [service.id]: [] }))
  }

  const visibleServices = services.filter(
    (s) => s.category_id === selectedCategory
  )

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Supabase error: {error}
        </div>
      )}

      <h2 className="mb-3 text-lg font-semibold">Choose a Service Category</h2>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
              selectedCategory === cat.id
                ? 'bg-slate-900 text-white'
                : 'border bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading services...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visibleServices.map((service) => {
            const addons = service.service_addons || []
            const checkedAddons = selectedAddonsMap[service.id] || []

            return (
              <div
                key={service.id}
                className="flex flex-col justify-between rounded-xl border bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{service.name}</h3>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        service.pricing_type === 'fixed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {service.pricing_type === 'fixed'
                        ? 'Fixed Price'
                        : 'Inspection Quote'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{service.description}</p>

                  {/* Optional Add-ons */}
                  {addons.length > 0 && (
                    <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Optional Add-ons
                      </p>
                      {addons.map((addon) => {
                        const isChecked = checkedAddons.some((a) => a.id === addon.id)
                        return (
                          <label
                            key={addon.id}
                            className="flex cursor-pointer items-center justify-between text-xs text-slate-700"
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleAddon(service.id, addon)}
                                className="rounded border-slate-300"
                              />
                              {addon.name}
                            </span>
                            <span className="font-medium">+₹{addon.price}</span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <div>
                    <span className="text-lg font-bold">₹{service.base_price}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      • {service.duration_mins} mins
                    </span>
                  </div>
                  <button
                    onClick={() => handleAdd(service)}
                    className="rounded-lg border border-slate-900 px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-900 hover:text-white"
                  >
                    Add +
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Sticky Bottom Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-20 mx-auto max-w-3xl">
          <div className="flex items-center justify-between rounded-xl bg-slate-900 px-5 py-3.5 text-white shadow-lg">
            <div>
              <p className="text-xs text-slate-300">
                {totalItems} {totalItems === 1 ? 'service' : 'services'} in cart
              </p>
              <p className="text-lg font-bold">₹{subtotal}</p>
            </div>
            <Link
              to="/checkout"
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              Proceed to Checkout →
            </Link>
          </div>
        </div>
      )}
    </main>
  )
}