import { auth, db } from './firebase.js'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js"
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js"

function saveUser(user) {
  localStorage.setItem('USER', JSON.stringify(user))
}

export async function login(email, password) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    const uid = cred.user.uid
    let profile = { uid, email: cred.user.email, username: cred.user.displayName || '' }
    try {
      const snap = await getDoc(doc(db, 'users', uid))
      if (snap.exists()) profile = { uid, ...snap.data() }
    } catch {}
    saveUser(profile)
    localStorage.setItem('ACTIVE_NAV', 'dashboard.html')
    return true
  } catch (e) {
    window.Utils && window.Utils.showToast ? window.Utils.showToast(e.message, 'error') : alert(e.message)
    return false
  }
}

export async function signup(username, email, password, firstName, lastName, phone) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName: username })
    const uid = cred.user.uid
    const profile = { uid, username, email, firstName, lastName, phone }
    await setDoc(doc(db, 'users', uid), profile)
    saveUser(profile)
    localStorage.setItem('ACTIVE_NAV', 'dashboard.html')
    return true
  } catch (e) {
    window.Utils && window.Utils.showToast ? window.Utils.showToast(e.message, 'error') : alert(e.message)
    return false
  }
}

export async function logout() {
  await signOut(auth)
  localStorage.removeItem('USER')
}

export function isLoggedIn() {
  return Boolean(auth.currentUser || localStorage.getItem('USER'))
}

export function protectPage() {
  if (!isLoggedIn()) window.location.href = './login.html'
}

window.Auth = { login, signup, logout, isLoggedIn, protectPage }
