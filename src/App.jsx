import { useState } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Header, Footer, ToastHost } from './components/ui.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import ChatWidget from './components/ChatWidget.jsx'
import Home from './pages/Home.jsx'
import Shop from './pages/Shop.jsx'
import Product from './pages/Product.jsx'
import Checkout from './pages/Checkout.jsx'
import OrderStatus from './pages/OrderStatus.jsx'
import Stylist from './pages/Stylist.jsx'
import Bundles from './pages/Bundles.jsx'
import Ops from './pages/Ops.jsx'
import { FAQ, About, Wishlist, TrackOrder, NotFound } from './pages/misc.jsx'

export default function App() {
  const [cartOpen, setCartOpen] = useState(false)
  return (
    <BrowserRouter>
      <Shell cartOpen={cartOpen} setCartOpen={setCartOpen} />
    </BrowserRouter>
  )
}

function Shell({ cartOpen, setCartOpen }) {
  const loc = useLocation()
  const bare = loc.pathname.startsWith('/checkout')
  return (
    <>
      {!bare && <Header onCartOpen={() => setCartOpen(true)} />}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/collections/:handle" element={<Shop scoped />} />
          <Route path="/product/:handle" element={<Product />} />
          <Route path="/stylist" element={<Stylist />} />
          <Route path="/bundles" element={<Bundles />} />
          <Route path="/bundles/:handle" element={<Bundles detail />} />
          <Route path="/ops" element={<Ops />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders/:id" element={<OrderStatus />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/about" element={<About />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!bare && <Footer />}
      {!bare && <ChatWidget />}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <ToastHost />
    </>
  )
}
