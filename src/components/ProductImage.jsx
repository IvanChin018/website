// Real photography with graceful fallback to generative SVG art.
import { useState } from 'react'
import ProductArt from './ProductArt.jsx'
import { px, productImages } from '../data/images.js'

export default function ProductImage({
  id = null,            // product id — picks shot `index` from its gallery
  art = null,           // fallback generative art descriptor { kind, accent }
  index = 0,            // which shot in the product's gallery
  photo = null,         // explicit pexels photo number (overrides id/index)
  w = 900,
  alt = 'Product',
  className = '',
  eager = false,
  zoom = null,
} = {}) {
  const [failed, setFailed] = useState(false)
  const list = id ? productImages[id] : null
  const num = photo ?? (list ? list[Math.min(index, list.length - 1)] : null)

  if (!num || failed) {
    return <ProductArt art={art || { kind: 'mat' }} seed={index} className={className} />
  }
  return (
    <img
      src={px(num, w)}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      style={{
        width: '100%', height: '100%', objectFit: 'cover', display: 'block',
        transform: zoom ? 'scale(2.1)' : 'scale(1)',
        transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : 'center',
        transition: 'transform .25s ease-out',
      }}
    />
  )
}
