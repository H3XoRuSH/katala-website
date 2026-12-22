// These public identifiers point to a private, rate-limited Katala service.
const API_BASE = 'https://katala-demo-api.samontegabriel2001.workers.dev'
const PARSE_URL = `${API_BASE}/parse`
const BETA_SIGNUP_URL = `${API_BASE}/beta-signup`
const SITE_KEY = '0x4AAAAAAG8gykxoWBTli4Af'

let turnstilePromise

function loadTurnstile() {
  if (typeof window.turnstile?.render === 'function') return Promise.resolve(window.turnstile)
  if (!turnstilePromise) {
    turnstilePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      const ready = () => {
        if (typeof window.turnstile?.render !== 'function') return
        clearTimeout(timeout)
        delete window.katalaTurnstileReady
        resolve(window.turnstile)
      }
      const fail = () => {
        clearTimeout(timeout)
        delete window.katalaTurnstileReady
        script.remove()
        reject(new Error('Visitor verification could not load. Please try again.'))
      }
      const timeout = setTimeout(fail, 30000)
      window.katalaTurnstileReady = ready
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=katalaTurnstileReady'
      script.async = true
      script.onload = ready
      script.onerror = fail
      document.head.append(script)
    }).catch(error => {
      turnstilePromise = undefined
      throw error
    })
  }
  return turnstilePromise
}

async function verifyVisitor(container, action) {
  const turnstile = await loadTurnstile()
  let widget
  let timeout
  try {
    return await new Promise((resolve, reject) => {
      const fail = () => reject(new Error('Visitor verification failed. Please try again.'))
      timeout = setTimeout(fail, 90000)
      widget = turnstile.render(container, {
        sitekey: SITE_KEY,
        action,
        appearance: 'interaction-only',
        theme: 'auto',
        size: 'flexible',
        retry: 'never',
        callback: resolve,
        'error-callback': fail,
        'expired-callback': fail,
        'timeout-callback': fail,
        'unsupported-callback': fail,
      })
    })
  } finally {
    clearTimeout(timeout)
    if (widget) turnstile.remove(widget)
  }
}

export async function requestDemoPreview(phrase, verificationContainer) {
  const token = await verifyVisitor(verificationContainer, 'reminder_demo')
  const response = await fetch(PARSE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    body: JSON.stringify({
      phrase,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      token,
    }),
    signal: AbortSignal.timeout(15000),
  })
  const body = await response.json()
  if (!response.ok) {
    throw new Error(typeof body.error === 'string' ? body.error : 'The demo is unavailable. Please try again.')
  }
  return body
}

export async function requestBetaSignup(email, verificationContainer) {
  const token = await verifyVisitor(verificationContainer, 'beta_signup')
  const response = await fetch(BETA_SIGNUP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    body: JSON.stringify({ email, token }),
    signal: AbortSignal.timeout(15000),
  })
  const body = await response.json()
  if (!response.ok) {
    throw new Error(typeof body.error === 'string' ? body.error : 'Registration is unavailable. Please try again.')
  }
  return body
}
