import { hotelApiConfig } from './config.js'
const storedBase = typeof localStorage !== 'undefined' ? localStorage.getItem('API_BASE_URL') : null
const API_BASE_URL = (typeof window !== 'undefined' && window.API_BASE_URL) || storedBase || 'http://localhost:5000'

async function request(path, opts = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, opts)
  const ct = res.headers.get('content-type') || ''
  const data = ct.includes('application/json') ? await res.json() : await res.text()
  if (!res.ok) throw new Error(typeof data === 'string' ? data : data.message || 'Request failed')
  return data
}

async function requestAbsolute(url, opts = {}) {
  const res = await fetch(url, opts)
  const ct = res.headers.get('content-type') || ''
  const data = ct.includes('application/json') ? await res.json() : await res.text()
  if (!res.ok) throw new Error(typeof data === 'string' ? data : data.message || 'Request failed')
  return data
}

export async function GET(path) {
  return request(path, { method: 'GET' })
}

export async function POST(path, body) {
  return request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

export async function authGET(path) {
  const token = localStorage.getItem('JWT_TOKEN')
  return request(path, { method: 'GET', headers: { Authorization: `Bearer ${token}` } })
}

export async function authPOST(path, body) {
  const token = localStorage.getItem('JWT_TOKEN')
  return request(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
}

export async function authPUT(path, body) {
  const token = localStorage.getItem('JWT_TOKEN')
  return request(path, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
}

export function buildExternalURL(path, params = {}) {
  const baseCfg = (hotelApiConfig && hotelApiConfig.base) || ''
  const baseEnv = ((typeof window !== 'undefined' && window.HOTEL_API_BASE) || localStorage.getItem('HOTEL_API_BASE') || '').replace(/\/$/, '')
  const base = (baseEnv || baseCfg).replace(/\/$/, '')
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== ''))).toString()
  const p = path.startsWith('/') ? path : '/' + path
  return base ? `${base}${p}${qs ? `?${qs}` : ''}` : `${p}${qs ? `?${qs}` : ''}`
}

export async function RAPIDGET(url, extraHeaders = {}) {
  const keyCfg = (hotelApiConfig && hotelApiConfig.key) || ''
  const hostCfg = (hotelApiConfig && hotelApiConfig.host) || ''
  const keyEnv = (typeof window !== 'undefined' && window.RAPIDAPI_KEY) || localStorage.getItem('RAPIDAPI_KEY')
  const hostEnv = (typeof window !== 'undefined' && window.RAPIDAPI_HOST) || localStorage.getItem('RAPIDAPI_HOST')
  const key = keyEnv || keyCfg
  const host = hostEnv || hostCfg
  const headers = { ...extraHeaders }
  if (key) headers['X-RapidAPI-Key'] = key
  if (host) headers['X-RapidAPI-Host'] = host
  return requestAbsolute(url, { method: 'GET', headers })
}

window.API = { GET, POST, authGET, authPOST, authPUT, RAPIDGET, buildExternalURL }
