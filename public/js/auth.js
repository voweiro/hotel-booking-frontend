import { POST } from './api.js'

function saveAuth(token, user) {
  localStorage.setItem('JWT_TOKEN', token)
  localStorage.setItem('USER', JSON.stringify(user))
}

export async function login(email, password) {
  try {
    const data = await POST('/api/auth/login', { email, password })
    saveAuth(data.token, data.user)
    localStorage.setItem('ACTIVE_NAV', 'dashboard.html')
    return true
  } catch (e) {
    window.Utils && window.Utils.showToast ? window.Utils.showToast(e.message, 'error') : alert(e.message)
    return false
  }
}

export async function signup(username, email, password, firstName, lastName, phone) {
  try {
    const data = await POST('/api/auth/signup', { username, email, password, firstName, lastName, phone })
    saveAuth(data.token, data.user)
    localStorage.setItem('ACTIVE_NAV', 'dashboard.html')
    return true
  } catch (e) {
    window.Utils && window.Utils.showToast ? window.Utils.showToast(e.message, 'error') : alert(e.message)
    return false
  }
}

export function logout() {
  localStorage.removeItem('JWT_TOKEN')
  localStorage.removeItem('USER')
}

export function isLoggedIn() {
  return Boolean(localStorage.getItem('JWT_TOKEN'))
}

export function protectPage() {
  if (!isLoggedIn()) window.location.href = './login.html'
}

window.Auth = { login, signup, logout, isLoggedIn, protectPage }