import { GET } from './api.js'
import { readURLParam } from './utils.js'

const id = readURLParam('id')
const carousel = document.getElementById('carousel')
const nameEl = document.getElementById('hotelName')
const priceEl = document.getElementById('hotelPrice')
const ratingEl = document.getElementById('hotelRating')
const descEl = document.getElementById('hotelDescription')
const amenitiesEl = document.getElementById('amenities')
const modal = document.getElementById('bookingModal')
const bookBtn = document.getElementById('bookNow')
const closeBtn = document.getElementById('closeModal')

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

async function loadDetails() {
  const h = await GET(`/api/hotels/${encodeURIComponent(id)}`)
  nameEl.textContent = h.name
  priceEl.textContent = h.price ? formatPrice(h.price) + ' / night' : ''
  ratingEl.innerHTML = `${renderStars(h.rating)}${h.rating ? ` <span class="rating-value">${h.rating}</span>` : ''}`
  descEl.textContent = h.description || ''
  carousel.innerHTML = ''
  const imgs = h.images && h.images.length ? h.images : [
    'https://images.unsplash.com/photo-1501117716987-c8e1ecb2102a?q=80&w=1200&auto=format&fit=crop'
  ]
  imgs.slice(0,4).forEach(src => {
    const img = document.createElement('img')
    img.src = src
    img.alt = h.name
    carousel.appendChild(img)
  })
  amenitiesEl.innerHTML = ''
  const amenities = h.amenities && h.amenities.length ? h.amenities : ['WiFi','Air conditioning','Breakfast']
  amenities.forEach(a => {
    const t = document.createElement('div')
    t.className = 'amenity'
    t.textContent = a
    amenitiesEl.appendChild(t)
  })
}

function openModal() { modal.classList.add('open') }
function closeModal() { modal.classList.remove('open') }

bookBtn.addEventListener('click', openModal)
closeBtn.addEventListener('click', closeModal)

loadDetails().catch(e => { descEl.textContent = e.message })

modal.addEventListener('click', (e) => { if (e.target === modal) closeModal() })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal() })