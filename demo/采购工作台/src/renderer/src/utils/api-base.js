const FALLBACK_API_BASE = 'http://127.0.0.1:8787'

function normalize(value) {
  return String(value || '').trim().replace(/\/+$/, '')
}

function getRuntimeDefaultBase() {
  if (typeof window !== 'undefined' && /^https?:/i.test(window.location?.protocol || '')) {
    return normalize(window.location.origin)
  }
  return FALLBACK_API_BASE
}

export function getApiBase() {
  try {
    const saved = normalize(localStorage.getItem('sxjkApiBase'))
    if (saved) return saved
  } catch {}
  return normalize(import.meta.env.VITE_API_BASE) || getRuntimeDefaultBase()
}

export function setApiBase(value) {
  const next = normalize(value)
  try {
    next ? localStorage.setItem('sxjkApiBase', next) : localStorage.removeItem('sxjkApiBase')
  } catch {}
  return next || getRuntimeDefaultBase()
}
