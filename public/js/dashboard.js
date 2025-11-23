import { authGET } from './api.js'
import { protectPage, logout } from './auth.js'
import { formatDate } from './utils.js'

const grid = document.getElementById('reservations')
const empty = document.getElementById('emptyMessage')
const logoutBtn = document.getElementById('logoutBtn')

protectPage()

async function load() {
  grid.innerHTML = ''
  for (let i = 0; i < 3; i++) {
    const sk = document.createElement('div')
    sk.className = 'skeleton skeleton-card'
    sk.innerHTML = `<div class="line" style="height:16px;margin:12px"></div><div class="line" style="width:70%"></div>`
    grid.appendChild(sk)
  }
  const items = await authGET('/api/reservations/me')
  grid.innerHTML = ''
  if (!items.length) {
    empty.style.display = 'block'
    return
  }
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
      </div>
    `
    grid.appendChild(card)
  })
}

logoutBtn.addEventListener('click', () => {
  logout()
  window.location.href = './index.html'
})

load().catch(e => { grid.innerHTML = `<p class="muted">${e.message}</p>` })