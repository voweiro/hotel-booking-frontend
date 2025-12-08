export function readURLParam(key) {
  const params = new URLSearchParams(window.location.search)
  return params.get(key)
}

export function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString()
}

export function showSpinner(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return
  const s = document.createElement('div')
  s.className = 'spinner'
  s.textContent = 'Loading...'
  el.appendChild(s)
  return () => s.remove()
}

export function setActiveNav() {
  const links = document.querySelectorAll('.nav-links a')
  const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase()
  const stored = (typeof localStorage !== 'undefined' && localStorage.getItem('ACTIVE_NAV')) || null
  const target = (stored || file).toLowerCase()
  links.forEach(a => {
    const href = (a.getAttribute('href') || '').toLowerCase()
    a.classList.toggle('active', href.endsWith(target))
  })
}

export function initNavbar() {
  const hamburger = document.getElementById('hamburger')
  const navLinks = document.getElementById('navLinks')
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      navLinks.classList.toggle('open')
      hamburger.classList.toggle('active')
      const expanded = hamburger.getAttribute('aria-expanded') === 'true'
      hamburger.setAttribute('aria-expanded', (!expanded).toString())
    })
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open')
        hamburger.classList.remove('active')
        hamburger.setAttribute('aria-expanded', 'false')
        const href = (a.getAttribute('href') || '').split('/').pop()
        try { localStorage.setItem('ACTIVE_NAV', href) } catch {}
        setActiveNav()
      })
    })
  }
  const nav = document.querySelector('.navbar')
  function onScroll() {
    if (!nav) return
    nav.classList.toggle('shrink', window.scrollY > 8)
  }
  window.addEventListener('scroll', onScroll)
  onScroll()
  setActiveNav()
  const logged = Boolean((typeof localStorage !== 'undefined' && localStorage.getItem('USER')) || (window.Auth && window.Auth.isLoggedIn && window.Auth.isLoggedIn()))
  const show = (suffix, cond) => { navLinks && navLinks.querySelectorAll(`a[href$="${suffix}"]`).forEach(a => { a.style.display = cond ? '' : 'none' }) }
  show('dashboard.html', logged)
  show('profile.html', logged)
  show('login.html', !logged)
  show('signup.html', !logged)
}

export function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('reveal-in') })
  }, { threshold: 0.15 })
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el))
  window.__revealObserver = observer
}

export function observeReveal(el) {
  if (window.__revealObserver && el) window.__revealObserver.observe(el)
}

export function showToast(message, type = '') {
  let host = document.querySelector('.toasts')
  if (!host) {
    host = document.createElement('div')
    host.className = 'toasts'
    document.body.appendChild(host)
  }
  const t = document.createElement('div')
  t.className = `toast ${type}`.trim()
  t.textContent = message
  host.appendChild(t)
  setTimeout(() => { t.remove() }, 3500)
}

window.Utils = { readURLParam, formatDate, showSpinner, initNavbar, setActiveNav, initReveal, observeReveal, showToast }
