import { readURLParam } from './utils.js'
import { isLoggedIn } from './auth.js'
import { auth, db } from './firebase.js'
import { addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js"
import { RAPIDGET, buildExternalURL } from './api.js'

const form = document.getElementById('bookingForm')
const modal = document.getElementById('bookingModal')

function ensureAuth() {
  if (!isLoggedIn()) window.location.href = './login.html'
}

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  ensureAuth()
  const id = readURLParam('id')
  const checkIn = document.getElementById('checkin').value
  const checkOut = document.getElementById('checkout').value
  const hotelName = document.getElementById('hotelName').textContent
  try {
    const uid = (auth.currentUser && auth.currentUser.uid) || (JSON.parse(localStorage.getItem('USER') || '{}').uid)
    const [infoRes, photosRes, revRes] = await Promise.all([
      RAPIDGET(buildExternalURL('/v1/hotels/data', { hotel_id: id, locale: 'en-us' })),
      RAPIDGET(buildExternalURL('/v1/hotels/photos', { hotel_id: id, locale: 'en-us' })),
      RAPIDGET(buildExternalURL('/v1/hotels/reviews', { hotel_id: id, locale: 'en-us', sort_type: 'SORT_RECENT_DESC' }))
    ])
    const info = (infoRes && infoRes) || {}
    const items = Array.isArray(photosRes) ? photosRes : (photosRes && photosRes.photos) || []
    const urls = items.map(p => p.url_max || p.url_original || p.url).filter(Boolean)
    const reviews = Array.isArray(revRes) ? revRes : (revRes && revRes.result) || []
    const avgScore = reviews.length ? reviews.reduce((s, r) => s + (Number(r.average_score) || 0), 0) / reviews.length : null
    const rating = avgScore ? (avgScore > 5 ? Math.round(((avgScore / 2)) * 2) / 2 : Math.round(avgScore * 2) / 2) : null
    const amen = ['WiFi','Air conditioning','Breakfast']
    const reviewList = reviews.slice(0, 20).map(r => ({
      title: r.title || '',
      body: r.pros || r.cons || '',
      score: Number(r.average_score) || null,
      author: (r.author && (r.author.name || '')) || '',
      date: r.date || ''
    }))
    const hotel = {
      name: info.name || hotelName,
      description: info.description || info.address || '',
      address: info.address || '',
      rating,
      images: (urls.length ? urls : ['https://images.unsplash.com/photo-1501117716987-c8e1ecb2102a?q=80&w=1200&auto=format&fit=crop']).slice(0, 8),
      amenities: amen,
      reviews: reviewList
    }
    const docRef = await addDoc(collection(db, 'hotel-bookings'), { userId: uid, hotelId: id, hotelName, checkIn, checkOut, createdAt: serverTimestamp(), hotel })
    window.Utils.showToast('Booking confirmed: ' + docRef.id, 'success')
    modal.classList.remove('open')
  } catch (e) {
    window.Utils.showToast(e.message, 'error')
  }
})
