import { readURLParam } from './utils.js'
import { RAPIDGET, buildExternalURL } from './api.js'

const id = readURLParam('id')
const carousel = document.getElementById('carousel')
const nameEl = document.getElementById('hotelName')
const priceEl = document.getElementById('hotelPrice')
const ratingEl = document.getElementById('hotelRating')
const descEl = document.getElementById('hotelDescription')
const amenitiesEl = document.getElementById('amenities')
const reviewsEl = document.getElementById('reviews')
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
  const infoRes = await RAPIDGET(buildExternalURL('/v1/hotels/data', { hotel_id: id, locale: 'en-us' }))
  const info = (infoRes && infoRes) || {}
  nameEl.textContent = info.name || ''
  descEl.textContent = info.description || info.address || ''
  const photosRes = await RAPIDGET(buildExternalURL('/v1/hotels/photos', { hotel_id: id, locale: 'en-us' }))
  const items = Array.isArray(photosRes) ? photosRes : (photosRes && photosRes.photos) || []
  const urls = items.map(p => p.url_max || p.url_original || p.url).filter(Boolean)
  carousel.innerHTML = ''
  const list = urls.length ? urls : ['https://images.unsplash.com/photo-1501117716987-c8e1ecb2102a?q=80&w=1200&auto=format&fit=crop']
  list.slice(0,4).forEach(src => {
    const img = document.createElement('img')
    img.src = src
    img.alt = info.name || ''
    carousel.appendChild(img)
  })
  const revRes = await RAPIDGET(buildExternalURL('/v1/hotels/reviews', { hotel_id: id, locale: 'en-us', sort_type: 'SORT_RECENT_DESC' }))
  const reviews = Array.isArray(revRes) ? revRes : (revRes && revRes.result) || []
  const avgScore = reviews.length ? reviews.reduce((s, r) => s + (Number(r.average_score) || 0), 0) / reviews.length : null
  const avg = avgScore ? (avgScore > 5 ? Math.round(((avgScore / 2)) * 2) / 2 : Math.round(avgScore * 2) / 2) : null
  ratingEl.innerHTML = `${renderStars(avg)}${avg ? ` <span class="rating-value">${avg}</span>` : ''}`
  amenitiesEl.innerHTML = ''
  const amenities = ['WiFi','Air conditioning','Breakfast']
  amenities.forEach(a => {
    const t = document.createElement('div')
    t.className = 'amenity'
    t.textContent = a
    amenitiesEl.appendChild(t)
  })
  if (reviewsEl) {
    reviewsEl.innerHTML = ''
    if (!reviews.length) {
      const p = document.createElement('p')
      p.className = 'muted'
      p.textContent = 'No reviews yet.'
      reviewsEl.appendChild(p)
    } else {
      reviews.slice(0, 10).forEach(r => {
        const card = document.createElement('div')
        card.className = 'card reveal'
        const title = r.title || ''
        const body = r.pros || r.cons || ''
        const score = Number(r.average_score) || null
        const author = r.author && (r.author.name || '')
        const date = r.date ? new Date(r.date.replace(' ', 'T')).toLocaleDateString() : ''
        card.innerHTML = `
          <div class="card-body">
            <div class="name">${title}</div>
            <div class="meta">
              ${score ? `${renderStars(score)} <span class="rating-value">${score}</span>` : ''}
              ${author ? `<span>by ${author}</span>` : ''}
              ${date ? `<span>${date}</span>` : ''}
            </div>
            <p class="muted">${body}</p>
          </div>
        `
        reviewsEl.appendChild(card)
      })
      if (window.Utils && window.Utils.initReveal) window.Utils.initReveal()
    }
  }
}

function openModal() { modal.classList.add('open') }
function closeModal() { modal.classList.remove('open') }

bookBtn.addEventListener('click', openModal)
closeBtn.addEventListener('click', closeModal)

loadDetails().catch(e => { descEl.textContent = e.message; if (window.Utils && window.Utils.showToast) window.Utils.showToast(e.message || 'Failed to load hotel details', 'error') })

modal.addEventListener('click', (e) => { if (e.target === modal) closeModal() })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal() })
