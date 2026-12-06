import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useCart } from '../context/CartContext'
import { 
  Sparkles, 
  Search, 
  Clock, 
  Check, 
  Plus, 
  ShieldCheck, 
  Percent, 
  Camera, 
  PaintBrush, 
  Wrench, 
  Home as HomeIcon, 
  Trash2 
} from 'lucide-react'

// Icon mapping based on slugs
const CATEGORY_ICONS = {
  'bathroom-cleaning': Trash2,
  'home-cleaning': HomeIcon,
  'appliance-repair': Wrench,
  'home-painting': PaintBrush,
  'cctv-services': Camera,
}

export default function Home() {
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [services, setServices] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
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
    setSelectedAddonsMap((prev) => ({ ...prev, [service.id]: [] }))
  }

  // Dual filtering: Handle category and live search queries dynamically
  const filteredServices = services.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.description?.toLowerCase().includes(searchQuery.toLowerCase())
    
    // Search overrides tab configuration for better lookups
    if (searchQuery) return matchesSearch
    return s.category_id === selectedCategory
  })

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* 1. Hero Spotlight & Live Search */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white px-4 py-10 sm:py-16">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="mx-auto max-w-4xl text-center relative z-10 space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-3 w-3 animate-spin" /> Trusted Experts, Zero Hassle
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Book Trusted Home Services <br />
            <span className="bg-gradient-to-r from-emerald-400 via-indigo-200 to-indigo-300 bg-clip-text text-transparent">
              In Just Few Clicks
            </span>
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            Get verified professionals for Cleaning, Appliance repair, Painting, CCTV & more. Upfront pricing, pay only after service.
          </p>

          {/* Luxury Search Bar */}
          <div className="pt-4 max-w-lg mx-auto">
            <div className="relative group shadow-lg rounded-2xl overflow-hidden bg-white/10 backdrop-blur-md border border-white/10 focus-within:border-indigo-400/50 transition-all">
              <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400 group-focus-within:text-white transition-colors" />
              <input
                type="text"
                placeholder="Search services (e.g., AC foam cleaning, CCTV, painting)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent pl-12 pr-4 py-3.5 text-sm text-white placeholder-slate-400 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Trust badging stripe */}
      <section className="bg-white border-b border-slate-200 py-3.5 px-4">
        <div className="mx-auto max-w-5xl flex flex-wrap gap-4 items-center justify-around text-xs text-slate-600 font-medium">
          <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-500" /> 100% Background Verified Pros</div>
          <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-indigo-500" /> Fast Response Within 60 Mins</div>
          <div className="flex items-center gap-2"><Percent className="h-4 w-4 text-amber-500" /> Affordable Upfront Pricing</div>
        </div>
      </section>

      {/* Catalog & Feed Layout */}
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-8">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Error: {error}
          </div>
        )}

        {/* Dynamic Navigation pills */}
        {!searchQuery && (
          <div className="space-y-3 mb-8">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Explore Categories</h3>
            <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
              {categories.map((cat) => {
                const IconComponent = CATEGORY_ICONS[cat.slug] || Sparkles
                const isSelected = selectedCategory === cat.id

                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-2 shrink-0 rounded-2xl px-4.5 py-3 text-sm font-bold transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-100 scale-102'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <IconComponent className={`h-4 w-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                    {cat.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Feedback results header */}
        {searchQuery && (
          <h3 className="text-sm font-bold text-slate-500 mb-6">
            Search Results for "{searchQuery}"
          </h3>
        )}

        {/* Service grid */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-48 rounded-2xl border bg-white animate-pulse" />
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white border max-w-md mx-auto px-4 shadow-sm">
            <Search className="h-8 w-8 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">No matching services found</p>
            <p className="text-xs text-slate-500 mt-1">Try another query or choose a standard category above.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredServices.map((service) => {
              const addons = service.service_addons || []
              const checkedAddons = selectedAddonsMap[service.id] || []

              return (
                <div
                  key={service.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200"
                >
                  <div>
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <h4 className="font-extrabold text-slate-900 group-hover:text-indigo-950 transition-colors">
                        {service.name}
                      </h4>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase ${
                          service.pricing_type === 'fixed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}
                      >
                        {service.pricing_type === 'fixed' ? 'Fixed Price' : 'Inspection Visit'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                      {service.description}
                    </p>

                    {/* Checkbox add-ons nested cards */}
                    {addons.length > 0 && (
                      <div className="mt-4.5 space-y-2 rounded-xl bg-slate-50/70 border border-slate-100 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Upgrade / Add Optional Extras
                        </p>
                        {addons.map((addon) => {
                          const isChecked = checkedAddons.some((a) => a.id === addon.id)
                          return (
                            <label
                              key={addon.id}
                              className={`flex cursor-pointer items-center justify-between rounded-lg p-1 px-1.5 transition-colors ${
                                isChecked ? 'bg-indigo-50/50 text-indigo-900' : 'text-slate-600 hover:bg-slate-100/50'
                              }`}
                            >
                              <span className="flex items-center gap-2 text-xs font-semibold">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleAddon(service.id, addon)}
                                  className="rounded text-indigo-600 focus:ring-indigo-500/20"
                                />
                                {addon.name}
                              </span>
                              <span className="text-xs font-bold text-slate-900">+₹{addon.price}</span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-xl font-black text-slate-900">₹{service.base_price}</span>
                      <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        • <Clock className="h-3 w-3" /> {service.duration_mins} mins
                      </span>
                    </div>
                    <button
                      onClick={() => handleAdd(service)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4.5 py-2 text-xs font-extrabold text-white transition-all shadow-xs hover:bg-indigo-600 active:scale-95"
                    >
                      <Plus className="h-3.5 w-3.5" /> Book Now
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Sliding drawer on load if basket has contents */}
        {totalItems > 0 && (
          <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl transform animate-slideUp">
            <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 border border-indigo-900/40 p-4 pl-5.5 text-white shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-indigo-500/20 p-2 text-indigo-300">
                  <Sparkles className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <p className="text-[11px] text-indigo-300 font-bold uppercase tracking-wider">
                    {totalItems} {totalItems === 1 ? 'service' : 'services'} added
                  </p>
                  <p className="text-lg font-black tracking-tight">₹{subtotal}</p>
                </div>
              </div>
              <Link
                to="/checkout"
                className="rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 px-5.5 py-2.5 text-xs font-black text-slate-950 shadow-md transition-all hover:scale-103 hover:shadow-lg active:scale-97"
              >
                Checkout & Schedule →
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}