import { authPOST } from './api.js'
import { readURLParam } from './utils.js'
import { isLoggedIn } from './auth.js'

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
    const data = await authPOST('/api/reservations', { hotelId: id, hotelName, checkIn, checkOut })
    window.Utils.showToast('Booking confirmed: ' + data.id, 'success')
    modal.classList.remove('open')
  } catch (e) {
    window.Utils.showToast(e.message, 'error')
  }
})