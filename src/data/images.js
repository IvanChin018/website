// ─── Photography layer ───────────────────────────────────────────────────────
// Real studio-grade photography (Pexels CDN, free to hotlink). Each product has
// a primary hero shot plus three detail shots so the gallery feels like a
// $10k Shopify Plus build. `px()` builds size-optimised CDN URLs.

export const px = (id, w = 900) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${Math.round(w * 1.2)}&fit=crop`

// keyed by product id → [primary, detail, detail, detail]
export const productImages = {
  'mdsk-001': [3756985, 3853991, 4249019, 2087254], // Atlas Desk Mat — leather / warm desk scenes
  'mdsk-002': [2740867, 3757120, 1361406, 3757131], // Orbit Laptop Stand — aluminium, tech
  'mdsk-003': [1661165, 3757129, 3853314, 2078774], // Pulse Wireless Charger — desk tech
  'mdsk-004': [265521, 3853151, 3853274, 3853412],  // Line Cable Clips — brass / cable styling
  'mdsk-005': [3334483, 3757061, 3757130, 3757132], // Slate Monitor Riser — stone & oak desks
  'mdsk-006': [4050369, 3853472, 3853611, 3853731], // Halo Desk Lamp — warm light scenes
  'mdsk-007': [12888554, 3853899, 3853921, 3853951],// Drift Valet Tray — wood / still life
  'mdsk-008': [3979295, 3854031, 3854111, 3082476], // Field Note Holder — paper / canvas
  'mdsk-009': [1729570, 3757135, 3757136, 3757137], // Knoll Headphone Stand — ash wood, audio
  'mdsk-010': [2662116, 3757138, 3757139, 3757140], // Terra Desk Organizer — concrete minimal
  'mdsk-011': [542397, 1866393, 1029885, 1287358],  // Shelf Studio — oak shelving / interiors
  'mdsk-012': [7163949, 7275899, 7711679, 8082205], // Keyone Keyboard — mechanical keyboard
}

// Editorial / lifestyle imagery for non-product placements
export const editorial = {
  hero: px(3756985, 1400),
  craft: px(1866393, 1200),
  story: px(1287358, 1200),
  quoteBg: px(265521, 1600),
  collection: {
    bestsellers: px(3756985, 800),
    'the-quiet-setup': px(4050369, 800),
    'warm-minimal': px(12888554, 800),
    'precision-tech': px(2740867, 800),
    'under-50': px(265521, 800),
  },
}

export function imagesFor(id) {
  const ids = productImages[id] || [3756985]
  return ids.map((n) => px(n))
}

export function primaryImage(id) {
  return px((productImages[id] || [3756985])[0])
}
