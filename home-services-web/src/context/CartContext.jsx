import { createContext, useContext, useState } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [items, setItems] = useState([])

  // Add a service (with optional selected addons) or increment quantity
  function addToCart(service, selectedAddons = []) {
    const addonKey = selectedAddons
      .map((a) => a.id)
      .sort()
      .join(',')
    const cartKey = `${service.id}_${addonKey}`

    setItems((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey)
      if (existing) {
        return prev.map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + 1 } : i
        )
      }
      return [...prev, { cartKey, service, addons: selectedAddons, quantity: 1 }]
    })
  }

  function updateQuantity(cartKey, delta) {
    setItems((prev) =>
      prev
        .map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    )
  }

  function clearCart() {
    setItems([])
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0)

  const subtotal = items.reduce((sum, i) => {
    const addonsTotal = i.addons.reduce((aSum, a) => aSum + Number(a.price), 0)
    return sum + (Number(i.service.base_price) + addonsTotal) * i.quantity
  }, 0)

  return (
    <CartContext.Provider
      value={{ items, addToCart, updateQuantity, clearCart, totalItems, subtotal }}
    >
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)