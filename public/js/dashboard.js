import { protectPage, logout } from './auth.js'
import { auth, db } from './firebase.js'
import { collection, query, where, getDocs, doc, getDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js"
import { formatDate } from './utils.js'

const grid = document.getElementById('reservations')
const empty = document.getElementById('emptyMessage')
const logoutBtn = document.getElementById('logoutBtn')
const modal = document.getElementById('reservationModal')
const resvName = document.getElementById('resvName')
const resvDates = document.getElementById('resvDates')
const viewHotelBtn = document.getElementById('viewHotelBtn')
const cancelBtn = document.getElementById('cancelReservation')
const closeBtn = document.getElementById('closeResvModal')

protectPage()

async function load() {
  grid.innerHTML = ''
  empty.style.display = 'none'
  for (let i = 0; i < 3; i++) {
    const sk = document.createElement('div')
    sk.className = 'skeleton skeleton-card'
    sk.innerHTML = `<div class="line" style="height:16px;margin:12px"></div><div class="line" style="width:70%"></div>`
    grid.appendChild(sk)
  }
  const uid = (auth.currentUser && auth.currentUser.uid) || (JSON.parse(localStorage.getItem('USER') || '{}').uid)
  if (!uid) { grid.innerHTML = ''; empty.style.display = 'block'; if (window.Utils && window.Utils.showToast) window.Utils.showToast('Please login to view reservations', 'warning'); return }
  const q = query(collection(db, 'hotel-bookings'), where('userId', '==', uid))
  const snap = await getDocs(q)
  const items = []
  snap.forEach(d => items.push({ id: d.id, ...d.data() }))
  grid.innerHTML = ''
  if (!items.length) {
    empty.style.display = 'block'
    if (window.Utils && window.Utils.showToast) window.Utils.showToast('No reservations found', 'info')
    return
  }
  empty.style.display = 'none'
  items.forEach(r => {
    const card = document.createElement('div')
    card.className = 'card reveal'
    card.innerHTML = `
      <div class="card-body">
        <div class="name">${r.hotelName}</div>
        <div class="meta">
          <span>Check-in: ${formatDate(r.checkIn)}</span>
          <span>Check-out: ${formatDate(r.checkOut)}</span>
        </div>
        <div class="actions" style="margin-top:0.5rem">
          <button class="btn btn-secondary btn-view" data-id="${r.id}">View</button>
        </div>
      </div>
    `
    grid.appendChild(card)
  })
  if (window.Utils && window.Utils.initReveal) window.Utils.initReveal()
}

logoutBtn.addEventListener('click', () => {
  logout()
  window.location.href = './index.html'
})

load().catch(e => { grid.innerHTML = `<p class="muted">${e.message}</p>`; if (window.Utils && window.Utils.showToast) window.Utils.showToast(e.message || 'Failed to load reservations', 'error') })
function openModal() { modal.classList.add('open') }
function closeModal() { modal.classList.remove('open') }

grid.addEventListener('click', async (e) => {
  const t = e.target
  if (t && t.classList.contains('btn-view')) {
    const id = t.getAttribute('data-id')
    try {
      const snap = await getDoc(doc(db, 'hotel-bookings', id))
      if (!snap.exists()) { window.Utils && window.Utils.showToast && window.Utils.showToast('Reservation not found', 'error'); return }
      const r = { id: snap.id, ...snap.data() }
      resvName.textContent = r.hotelName || ''
      resvDates.textContent = `Check-in ${formatDate(r.checkIn)} • Check-out ${formatDate(r.checkOut)}`
      viewHotelBtn.href = `./hotel.html?id=${encodeURIComponent(r.hotelId)}`
      cancelBtn.setAttribute('data-id', r.id)
      openModal()
    } catch (err) {
      window.Utils && window.Utils.showToast && window.Utils.showToast(err.message || 'Failed to load reservation', 'error')
    }
  }
})

cancelBtn.addEventListener('click', async () => {
  const id = cancelBtn.getAttribute('data-id')
  if (!id) return
  try {
    await deleteDoc(doc(db, 'hotel-bookings', id))
    window.Utils && window.Utils.showToast && window.Utils.showToast('Reservation canceled', 'success')
    closeModal()
    load()
  } catch (e) {
    window.Utils && window.Utils.showToast && window.Utils.showToast(e.message || 'Failed to cancel reservation', 'error')
  }
})

closeBtn.addEventListener('click', closeModal)
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal() })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal() })
