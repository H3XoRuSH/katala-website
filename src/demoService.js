// These public identifiers point to a private, rate-limited parsing service.
const API_URL = 'https://katala-demo-api.samontegabriel2001.workers.dev/parse'
const SITE_KEY = '0x4AAAAAAG8gykxoWBTli4Af'

let turnstilePromise

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!turnstilePromise) {
    turnstilePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      const fail = () => {
        clearTimeout(timeout)
        script.remove()
        reject(new Error('Visitor verification could not load. Please try again.'))
      }
      const timeout = setTimeout(fail, 15000)
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.onload = () => {
        if (!window.turnstile) {
          fail()
          return
        }
        window.turnstile.ready(() => {
          clearTimeout(timeout)
          resolve(window.turnstile)
        })
      }
      script.onerror = fail
      document.head.append(script)
    }).catch(error => {
      turnstilePromise = undefined
      throw error
    })
  }
  return turnstilePromise
}

async function verifyVisitor(container) {
  const turnstile = await loadTurnstile()
  let widget
  let timeout
  try {
    return await new Promise((resolve, reject) => {
      const fail = () => reject(new Error('Visitor verification failed. Please try again.'))
      timeout = setTimeout(fail, 90000)
      widget = turnstile.render(container, {
        sitekey: SITE_KEY,
        action: 'reminder_demo',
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
  const token = await verifyVisitor(verificationContainer)
  const response = await fetch(API_URL, {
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
