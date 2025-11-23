import { GET } from './api.js'
import { readURLParam } from './utils.js'

const grid = document.getElementById('hotelGrid')

function formatPrice(n) {
  if (!n && n !== 0) return ''
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n) } catch { return '$' + n }
}

function renderStars(value) {
  const v = Math.round((Number(value) || 0) * 2) / 2
  const stars = [1,2,3,4,5].map(i => {
    const diff = v - i
    const type = diff >= 0 ? 'full' : (diff === -0.5 ? 'half' : 'empty')
    if (type === 'full') return '<svg class="star" width="16" height="16" viewBox="0 0 24 24"><path d="M12 .587l3.668 7.431 8.2 1.193-5.934 5.787 1.401 8.168L12 18.896l-7.335 4.27 1.401-8.168L.132 9.211l8.2-1.193L12 .587z"/></svg>'
    if (type === 'half') return '<svg class="star" width="16" height="16" viewBox="0 0 24 24"><defs><linearGradient id="grad"><stop offset="50%" stop-color="currentColor"/><stop offset="50%" stop-color="transparent"/></linearGradient></defs><path d="M12 .587l3.668 7.431 8.2 1.193-5.934 5.787 1.401 8.168L12 18.896l-7.335 4.27 1.401-8.168L.132 9.211l8.2-1.193L12 .587z" fill="url(#grad)"/></svg>'
    return '<svg class="star" width="16" height="16" viewBox="0 0 24 24"><path d="M12 .587l3.668 7.431 8.2 1.193-5.934 5.787 1.401 8.168L12 18.896l-7.335 4.27 1.401-8.168L.132 9.211l8.2-1.193L12 .587z" opacity="0.3"/></svg>'
  })
  return `<span class="rating-stars">${stars.join('')}</span>`
}

function setSkeleton(count = 8) {
  grid.innerHTML = ''
  for (let i = 0; i < count; i++) {
    const sk = document.createElement('div')
    sk.className = 'skeleton skeleton-card'
    sk.innerHTML = `<div class="media"></div><div class="line"></div><div class="line" style="width:60%"></div>`
    grid.appendChild(sk)
  }
}

async function load() {
  setSkeleton(8)
  const city = readURLParam('city') || 'Dubai'
  const hotels = await GET(`/api/hotels/search?city=${encodeURIComponent(city)}`)
  grid.innerHTML = ''
  hotels.forEach(h => {
    const card = document.createElement('div')
    card.className = 'card hotel-card reveal'
    const img = (h.images && h.images[0]) || 'https://images.unsplash.com/photo-1501117716987-c8e1ecb2102a?q=80&w=1200&auto=format&fit=crop'
    card.innerHTML = `
      <img src="${img}" alt="${h.name}" />
      <div class="card-body">
        <div class="name">${h.name}</div>
        <div class="meta">
          <span class="rating">${renderStars(h.rating)}${h.rating ? ` <span class="rating-value">${h.rating}</span>` : ''}</span>
          <span class="price">${h.price ? formatPrice(h.price) + ' / night' : ''}</span>
        </div>
        <div class="actions">
          <a class="btn btn-secondary" href="./hotel.html?id=${encodeURIComponent(h.id)}">View Details</a>
        </div>
      </div>
    `
    grid.appendChild(card)
  })
}

load().catch(e => { grid.innerHTML = `<p class="muted">${e.message}</p>` })