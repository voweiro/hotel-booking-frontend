import { readURLParam } from './utils.js'
import { RAPIDGET, buildExternalURL } from './api.js'

const grid = document.getElementById('hotelGrid')
const searchCityInput = document.getElementById('searchCity')
const suggestionsEl = document.getElementById('suggestions')
const checkinInput = document.getElementById('checkinInput')
const checkoutInput = document.getElementById('checkoutInput')
const guestsInput = document.getElementById('guestsInput')
const sortSelect = document.getElementById('sortSelect')
const categorySelect = document.getElementById('categorySelect')
const priceMinInput = document.getElementById('priceMin')
const priceMaxInput = document.getElementById('priceMax')
const ratingMinInput = document.getElementById('ratingMin')
const applyBtn = document.getElementById('applyFilters')
const loadMoreBtn = document.getElementById('loadMoreBtn')
const sentinel = document.getElementById('sentinel')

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

let state = {
  city: readURLParam('city') || 'Amsterdam',
  checkin: readURLParam('checkin') || new Date(Date.now() + 7*24*60*60*1000).toISOString().slice(0,10),
  checkout: readURLParam('checkout') || new Date(Date.now() + 9*24*60*60*1000).toISOString().slice(0,10),
  guests: Number(readURLParam('guests') || 1),
  page: 0,
  loading: false,
  hasMore: true,
  dest: null,
  results: [],
  refreshTimer: null
}
let filters = { category: '', priceMin: '', priceMax: '', ratingMin: '' }
let sortBy = 'popularity'

function hotelRating(h) {
  return h.class || (h.review_score ? (h.review_score / 2) : null)
}

function priceInfo(h) {
  const amt = (h.min_total_price !== undefined && h.min_total_price !== null) ? Number(h.min_total_price) : (
    h.price_breakdown ? (h.price_breakdown.gross_price ?? h.price_breakdown.all_inclusive_price ?? h.price_breakdown.total_price) : undefined
  )
  const curr = h.currency || (h.price_breakdown && h.price_breakdown.currency) || undefined
  return { amount: amt !== undefined ? Number(amt) : null, currency: curr }
}

function priceValue(h) { const p = priceInfo(h); return p.amount !== null ? Number(p.amount) : null }

function formatCurrency(amount, currency) {
  if (amount === undefined || amount === null) return ''
  const a = Number(amount)
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format(a) } catch { return `${currency || ''} ${a}` }
}

function renderCard(h) {
  const card = document.createElement('div')
  card.className = 'card hotel-card reveal'
  const img = 'https://images.unsplash.com/photo-1501117716987-c8e1ecb2102a?q=80&w=1200&auto=format&fit=crop'
  card.innerHTML = `
    <img src="${img}" alt="${h.hotel_name || 'Image not available'}" />
    <div class="card-body">
      <div class="name">${h.hotel_name || ''}</div>
      <div class="meta">
        <span class="rating">${renderStars(hotelRating(h))}${hotelRating(h) ? ` <span class="rating-value">${(h.class || (h.review_score ? Math.round(h.review_score/2*10)/10 : ''))}</span>` : ''}</span>
        <span class="price">${(() => { const p = priceInfo(h); return formatCurrency(p.amount, p.currency) })()}</span>
      </div>
      <div class="actions">
        <a class="btn btn-secondary" href="./hotel.html?id=${encodeURIComponent(h.hotel_id)}">View Details</a>
      </div>
    </div>
  `
  grid.appendChild(card)
  fetchPhotoByHotelId(h.hotel_id).then(src => {
    const imgEl = card.querySelector('img')
    if (!imgEl) return
    if (src) imgEl.src = src
    imgEl.onerror = () => { imgEl.src = img; imgEl.alt = 'Image not available' }
  })
}

function applyFiltersAndSort() {
  grid.innerHTML = ''
  let list = state.results.slice()
  const cat = filters.category ? Number(filters.category) : null
  const pmin = filters.priceMin ? Number(filters.priceMin) : null
  const pmax = filters.priceMax ? Number(filters.priceMax) : null
  const rmin = filters.ratingMin ? Number(filters.ratingMin) : null
  list = list.filter(h => {
    const rating = hotelRating(h) || 0
    const price = priceValue(h)
    if (cat && Math.round(h.class || 0) < cat) return false
    if (pmin !== null && price !== null && price < pmin) return false
    if (pmax !== null && price !== null && price > pmax) return false
    if (rmin !== null && rating < rmin) return false
    return true
  })
  if (sortBy === 'price_asc') list.sort((a,b) => (priceValue(a) ?? Infinity) - (priceValue(b) ?? Infinity))
  else if (sortBy === 'price_desc') list.sort((a,b) => (priceValue(b) ?? -Infinity) - (priceValue(a) ?? -Infinity))
  else if (sortBy === 'rating_desc') list.sort((a,b) => (hotelRating(b)||0) - (hotelRating(a)||0))
  list.forEach(renderCard)
  if (window.Utils && window.Utils.initReveal) window.Utils.initReveal()
}

async function ensureDestination(city) {
  const dest = await resolveDestination(city)
  if (!dest) { grid.innerHTML = `<p class="muted">No destination found for ${city}</p>`; window.Utils && window.Utils.showToast(`No destination found for ${city}`, 'error'); return null }
  state.dest = dest
  return dest
}

async function fetchPage(page) {
  if (!state.dest) { const d = await ensureDestination(state.city); if (!d) return [] }
  const url = buildExternalURL('/v1/hotels/search', { checkin_date: state.checkin, checkout_date: state.checkout, adults_number: state.guests, dest_id: state.dest.dest_id, dest_type: state.dest.dest_type, order_by: 'popularity', locale: 'en-us', units: 'metric', page_number: page, filter_by_currency: 'USD', room_number: 1 })
  const res = await RAPIDGET(url)
  return (res && res.result) || []
}

async function loadInitial() {
  setSkeleton(8)
  state.page = 0
  state.results = []
  const items = await fetchPage(0)
  if (!items.length) { grid.innerHTML = `<p class="muted">No hotels found for ${state.city}</p>`; window.Utils && window.Utils.showToast(`No hotels found for ${state.city}`, 'warning'); state.hasMore = false; return }
  state.results = items
  state.hasMore = true
  applyFiltersAndSort()
}

async function loadMore() {
  if (state.loading || !state.hasMore) return
  state.loading = true
  const next = state.page + 1
  const items = await fetchPage(next)
  state.page = next
  if (!items.length) { state.hasMore = false; state.loading = false; return }
  const map = new Map(state.results.map(h => [h.hotel_id, h]))
  items.forEach(h => { if (!map.has(h.hotel_id)) map.set(h.hotel_id, h) })
  state.results = Array.from(map.values())
  state.loading = false
  applyFiltersAndSort()
}

function setupInfiniteScroll() {
  if (!sentinel) return
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) loadMore() })
  })
  io.observe(sentinel)
  if (loadMoreBtn) { loadMoreBtn.style.display = 'block'; loadMoreBtn.addEventListener('click', loadMore) }
}

function setupInputs() {
  if (checkinInput && !checkinInput.value) checkinInput.value = state.checkin
  if (checkoutInput && !checkoutInput.value) checkoutInput.value = state.checkout
  if (guestsInput && !guestsInput.value) guestsInput.value = String(state.guests)
  function debounce(fn, ms = 300) { let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms) } }
  const fetchSuggestions = debounce(async (q) => {
    if (!q || q.length < 2) { suggestionsEl.innerHTML = ''; suggestionsEl.style.display = 'none'; return }
    try {
      const r = await RAPIDGET(buildExternalURL('/v1/hotels/locations', { name: q, locale: 'en-us' }))
      const arr = Array.isArray(r) ? r : (r && (r.result || r.data || r.destinations)) || []
      suggestionsEl.innerHTML = ''
      arr.slice(0,6).forEach(item => {
        const a = document.createElement('a')
        a.href = '#'
        a.className = 'dropdown-item'
        a.textContent = item.name || item.city_name || item.label || ''
        a.addEventListener('click', (e) => { e.preventDefault(); state.city = a.textContent; searchCityInput.value = state.city; suggestionsEl.style.display = 'none'; loadInitial() })
        suggestionsEl.appendChild(a)
      })
      suggestionsEl.style.display = arr.length ? 'block' : 'none'
    } catch {}
  }, 300)
  if (searchCityInput) searchCityInput.addEventListener('input', (e) => fetchSuggestions(e.target.value.trim()))
  if (sortSelect) sortSelect.addEventListener('change', (e) => { sortBy = e.target.value; applyFiltersAndSort() })
  if (applyBtn) applyBtn.addEventListener('click', () => {
    filters = { category: categorySelect && categorySelect.value || '', priceMin: priceMinInput && priceMinInput.value || '', priceMax: priceMaxInput && priceMaxInput.value || '', ratingMin: ratingMinInput && ratingMinInput.value || '' }
    state.checkin = checkinInput ? checkinInput.value || state.checkin : state.checkin
    state.checkout = checkoutInput ? checkoutInput.value || state.checkout : state.checkout
    state.guests = guestsInput ? Number(guestsInput.value || state.guests) : state.guests
    loadInitial()
  })
}

function setupAutoRefresh() {
  if (state.refreshTimer) clearInterval(state.refreshTimer)
  state.refreshTimer = setInterval(async () => {
    if (!state.dest) return
    const items = await fetchPage(0)
    const map = new Map(state.results.map(h => [h.hotel_id, h]))
    items.forEach(h => { map.set(h.hotel_id, h) })
    state.results = Array.from(map.values())
    applyFiltersAndSort()
  }, 60000)
}

setupInputs()
loadInitial().catch(e => { grid.innerHTML = `<p class="muted">${e.message}</p>` })
setupInfiniteScroll()
setupAutoRefresh()
