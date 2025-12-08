import { readURLParam } from './utils.js'
import { RAPIDGET, buildExternalURL } from './api.js'

const grid = document.getElementById('hotelGrid')

function formatPriceLevel(n) {
  if (n === undefined || n === null) return ''
  const lvl = Math.max(0, Math.min(4, Number(n)))
  return '$'.repeat(lvl + 1)
}

async function resolveDestination(name) {
  try {
    const r = await RAPIDGET(buildExternalURL('/v1/hotels/locations', { name, locale: 'en-us' }))
    const arr = Array.isArray(r) ? r : (r && (r.result || r.data || r.destinations)) || []
    const first = Array.isArray(arr) ? (arr.find(x => x.dest_type === 'city') || arr[0]) : null
    return first ? { dest_id: first.dest_id, dest_type: first.dest_type } : null
  } catch {
    return null
  }
}

async function fetchPhotoByHotelId(hotelId) {
  try {
    const r = await RAPIDGET(buildExternalURL('/v1/hotels/photos', { hotel_id: hotelId, locale: 'en-us' }))
    const items = Array.isArray(r) ? r : (r && r.photos) || []
    const urls = items.map(p => p.url_max || p.url_original || p.url).filter(Boolean)
    return urls.length ? urls[0] : null
  } catch (e) {
    return null
  }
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
  const city = readURLParam('city') || 'Amsterdam'
  const checkin = readURLParam('checkin') || new Date(Date.now() + 7*24*60*60*1000).toISOString().slice(0,10)
  const checkout = readURLParam('checkout') || new Date(Date.now() + 9*24*60*60*1000).toISOString().slice(0,10)
  const guests = Number(readURLParam('guests') || 1)
  const dest = await resolveDestination(city)
  if (!dest) { grid.innerHTML = `<p class="muted">No destination found for ${city}</p>`; window.Utils && window.Utils.showToast(`No destination found for ${city}`, 'error'); return }
  console.log('Resolved destination', dest)
  const url = buildExternalURL('/v1/hotels/search', { checkin_date: checkin, checkout_date: checkout, adults_number: guests, dest_id: dest.dest_id, dest_type: dest.dest_type, order_by: 'popularity', locale: 'en-us', units: 'metric', page_number: 0, filter_by_currency: 'USD', room_number: 1 })
  console.log('Search URL', url)
  const res = await RAPIDGET(url)
  const hotels = (res && res.result) || []
  if (!hotels.length) { grid.innerHTML = `<p class="muted">No hotels found for ${city}</p>`; window.Utils && window.Utils.showToast(`No hotels found for ${city}`, 'warning'); return }
  grid.innerHTML = ''
  hotels.forEach(h => {
    const card = document.createElement('div')
    card.className = 'card hotel-card reveal'
    const img = 'https://images.unsplash.com/photo-1501117716987-c8e1ecb2102a?q=80&w=1200&auto=format&fit=crop'
    card.innerHTML = `
      <img src="${img}" alt="${h.hotel_name || ''}" />
      <div class="card-body">
        <div class="name">${h.hotel_name || ''}</div>
        <div class="meta">
          <span class="rating">${renderStars((h.class || (h.review_score ? h.review_score / 2 : null)))}${(h.class || h.review_score) ? ` <span class="rating-value">${(h.class || (h.review_score ? Math.round(h.review_score/2*10)/10 : ''))}</span>` : ''}</span>
          <span class="price">${h.min_total_price !== undefined ? `${h.currency || ''} ${h.min_total_price}` : ''}</span>
        </div>
        <div class="actions">
          <a class="btn btn-secondary" href="./hotel.html?id=${encodeURIComponent(h.hotel_id)}">View Details</a>
        </div>
      </div>
    `
    grid.appendChild(card)
    fetchPhotoByHotelId(h.hotel_id).then(src => { if (src) { const imgEl = card.querySelector('img'); if (imgEl) imgEl.src = src } })
  })
  if (window.Utils && window.Utils.initReveal) window.Utils.initReveal()
}

load().catch(e => { grid.innerHTML = `<p class="muted">${e.message}</p>` })
