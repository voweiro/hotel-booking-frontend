import { protectPage } from './auth.js'
import { auth, db } from './firebase.js'
import { doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js"
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js"

protectPage()

const pf = document.getElementById('profileForm')
const passf = document.getElementById('passwordForm')

async function loadMe() {
  try {
    const uid = (auth.currentUser && auth.currentUser.uid) || (JSON.parse(localStorage.getItem('USER') || '{}').uid)
    const snap = await getDoc(doc(db, 'users', uid))
    const me = snap.exists() ? snap.data() : JSON.parse(localStorage.getItem('USER') || '{}')
    document.getElementById('firstName').value = me.firstName || ''
    document.getElementById('lastName').value = me.lastName || ''
    document.getElementById('phone').value = me.phone || ''
    document.getElementById('username').value = me.username || ''
    document.getElementById('email').value = me.email || ''
  } catch (e) {
    window.Utils.showToast(e.message, 'error')
  }
}

pf.addEventListener('submit', async (e) => {
  e.preventDefault()
  const payload = {
    firstName: document.getElementById('firstName').value.trim(),
    lastName: document.getElementById('lastName').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    username: document.getElementById('username').value.trim(),
    email: document.getElementById('email').value.trim(),
  }
  try {
    const uid = (auth.currentUser && auth.currentUser.uid) || (JSON.parse(localStorage.getItem('USER') || '{}').uid)
    await updateDoc(doc(db, 'users', uid), payload)
    const updated = { uid, ...payload }
    localStorage.setItem('USER', JSON.stringify(updated))
    window.Utils.showToast('Profile updated', 'success')
  } catch (e) {
    window.Utils.showToast(e.message, 'error')
  }
})

passf.addEventListener('submit', async (e) => {
  e.preventDefault()
  const currentPassword = document.getElementById('currentPassword').value
  const newPassword = document.getElementById('newPassword').value
  try {
    const user = auth.currentUser
    const email = user && user.email
    const cred = EmailAuthProvider.credential(email, currentPassword)
    await reauthenticateWithCredential(user, cred)
    await updatePassword(user, newPassword)
    window.Utils.showToast('Password updated', 'success')
    document.getElementById('currentPassword').value = ''
    document.getElementById('newPassword').value = ''
  } catch (e) {
    window.Utils.showToast(e.message, 'error')
  }
})

loadMe()
