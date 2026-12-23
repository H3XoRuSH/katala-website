<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import ReminderDemo from './components/ReminderDemo.vue'
import BetaSignup from './components/BetaSignup.vue'
import logo from '../assets/katala-icon.png'
import homeScreenshot from '../assets/app-home.png'
import previewScreenshot from '../assets/app-preview.png'
import widgetScreenshot from '../assets/app-widget.png'

const demoVideo = `${import.meta.env.BASE_URL}demo/katala-demo.mp4`
const demoPoster = `${import.meta.env.BASE_URL}demo/katala-demo-poster.jpg`

const sections = [
  { id: 'intro', label: 'Overview', href: '#intro' },
  { id: 'watch-demo', label: 'Video walkthrough', href: '#watch-demo' },
  { id: 'how-it-works', label: 'Live demo', href: '#how-it-works' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'privacy', label: 'Privacy', href: '#privacy' },
  { id: 'beta', label: 'Android beta', href: '#beta' },
  { id: 'support', label: 'Support', href: '#support' },
]

const phraseExamples = [
  { phrase: '“Tuwing 15 at 30”', lang: 'fil', parsed: 'Payday · 15th & 30th' },
  { phrase: '“Sa makalawa ng 3pm”', lang: 'fil', parsed: 'In 2 days · 3:00 PM' },
  { phrase: '“Bukas ng 9am”', lang: 'fil', parsed: 'Tomorrow · 9:00 AM' },
  { phrase: '“In 20 minutes”', lang: undefined, parsed: 'Today · in 20 min' },
]

const routineDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

const activeSection = ref('intro')
const featuresSection = ref(null)
const featuresInView = ref(false)
const activePhraseIndex = ref(0)

let cleanupScrollSync = null
let cleanupFeatureMotion = null
let phraseTimer = null

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function stopPhraseCycle() {
  if (phraseTimer !== null) {
    clearInterval(phraseTimer)
    phraseTimer = null
  }
}

function startPhraseCycle() {
  stopPhraseCycle()
  if (!featuresInView.value || prefersReducedMotion()) return
  phraseTimer = window.setInterval(() => {
    activePhraseIndex.value = (activePhraseIndex.value + 1) % phraseExamples.length
  }, 2800)
}

function selectPhrase(index) {
  activePhraseIndex.value = index
  startPhraseCycle()
}

function syncFromSnapTarget(target) {
  if (!target) return

  if (target.matches('.site-header') || target.id === 'intro') {
    activeSection.value = 'intro'
    return
  }

  if (sections.some(section => section.id === target.id)) {
    activeSection.value = target.id
  }
}

function getScrollBehavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

function jumpToSection(section) {
  activeSection.value = section.id
  if (section.id === 'intro') {
    window.scrollTo({ top: 0, behavior: getScrollBehavior() })
    return
  }
  document.getElementById(section.id)?.scrollIntoView({
    behavior: getScrollBehavior(),
    block: 'start',
  })
}

onMounted(() => {
  const snapTargets = Array.from(
    document.querySelectorAll('.site-header, #watch-demo, #how-it-works, #features, #privacy, #beta, #support'),
  )

  const syncCurrentTarget = () => {
    const closest = snapTargets.reduce((best, target) => {
      const distance = Math.abs(target.getBoundingClientRect().top)
      return !best || distance < best.distance ? { target, distance } : best
    }, null)

    if (closest) {
      syncFromSnapTarget(closest.target)
    }
  }

  const rafId = requestAnimationFrame(syncCurrentTarget)

  const handleSnap = (event) => {
    syncFromSnapTarget(event.snapTargetBlock)
  }

  const supportsSnapEvents = 'onscrollsnapchange' in document
  if (supportsSnapEvents) {
    document.addEventListener('scrollsnapchanging', handleSnap)
    document.addEventListener('scrollsnapchange', handleSnap)
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))

      if (visible[0]) {
        syncFromSnapTarget(visible[0].target)
      }
    },
    {
      rootMargin: '-18% 0px -58% 0px',
      threshold: 0,
    },
  )

  if (!supportsSnapEvents) {
    snapTargets.forEach(target => observer.observe(target))
    cleanupScrollSync = () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  } else {
    // Also observe for initial hash loads or short viewports where scroll-snap is disabled.
    const mq = window.matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 36rem)')
    const syncObserverMode = () => {
      observer.disconnect()
      if (!mq.matches) {
        snapTargets.forEach(target => observer.observe(target))
      }
    }
    syncObserverMode()
    mq.addEventListener('change', syncObserverMode)
    cleanupScrollSync = () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('scrollsnapchanging', handleSnap)
      document.removeEventListener('scrollsnapchange', handleSnap)
      mq.removeEventListener('change', syncObserverMode)
      observer.disconnect()
    }
  }

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const handleReducedMotionChange = () => {
    if (reducedMotionMq.matches) stopPhraseCycle()
    else startPhraseCycle()
  }
  reducedMotionMq.addEventListener('change', handleReducedMotionChange)

  const featureObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      featuresInView.value = Boolean(entry?.isIntersecting)
      if (featuresInView.value) startPhraseCycle()
      else stopPhraseCycle()
    },
    { threshold: 0.2 },
  )
  if (featuresSection.value) {
    featureObserver.observe(featuresSection.value)
  }

  cleanupFeatureMotion = () => {
    stopPhraseCycle()
    reducedMotionMq.removeEventListener('change', handleReducedMotionChange)
    featureObserver.disconnect()
  }
})

onBeforeUnmount(() => {
  cleanupScrollSync?.()
  cleanupFeatureMotion?.()
})

function tiltPreview(event) {
  if (event.pointerType !== 'mouse' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return

  const panel = event.currentTarget
  const bounds = panel.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width - 0.5
  const y = (event.clientY - bounds.top) / bounds.height - 0.5

  panel.style.setProperty('--preview-tilt-x', `${-y * 8}deg`)
  panel.style.setProperty('--preview-tilt-y', `${x * 8}deg`)
}

function resetPreview(event) {
  event.currentTarget.style.removeProperty('--preview-tilt-x')
  event.currentTarget.style.removeProperty('--preview-tilt-y')
}
</script>

<template>
  <SiteHeader />
  <nav class="section-rail" aria-label="Page sections">
    <a
      v-for="section in sections"
      :key="section.id"
      :href="section.href"
      class="section-rail-link"
      :aria-label="section.label"
      :aria-current="activeSection === section.id ? 'location' : undefined"
      @click.prevent="jumpToSection(section)"
    >
      <span class="section-rail-dot" aria-hidden="true"></span>
      <span class="section-rail-tip" aria-hidden="true">{{ section.label }}</span>
    </a>
  </nav>
  <main id="main">
    <div id="intro" class="landing-intro">
      <section class="hero shell" aria-labelledby="hero-title">
        <div class="hero-copy">
          <h1 id="hero-title" aria-label="Say it. Set it. Remember it.">
            <span class="hero-line"><span>Say it. Set it.</span></span>
            <span class="hero-line"><span>Remember it.</span></span>
          </h1>
          <p class="hero-lead">Say what's on your mind. Katala turns everyday words into reminders, keeps your plans close, and lets you get on with life.</p>
          <div class="hero-actions">
            <a class="button" href="#beta">Join Android beta</a>
            <a class="text-link" href="#watch-demo">See how it works</a>
          </div>
          <ul class="hero-points" aria-label="Katala benefits">
            <li><span aria-hidden="true">✓</span> English &amp; Taglish</li>
            <li><span aria-hidden="true">✓</span> 1-tap PH app actions</li>
            <li><span aria-hidden="true">✓</span> Works offline &middot; No account</li>
          </ul>
        </div>

        <figure class="hero-visual">
          <div class="visual-inset" @pointermove="tiltPreview" @pointerleave="resetPreview" @pointercancel="resetPreview">
            <div class="screen-layer screen-layer-primary">
              <img class="app-screen screenshot-primary" :src="homeScreenshot" alt="Katala home screen with the reminder overview and upcoming reminders" width="1080" height="2400" fetchpriority="high">
            </div>
            <div class="screen-layer screen-layer-secondary">
              <img class="app-screen screenshot-secondary" :src="previewScreenshot" alt="Katala reminder creation preview showing the parsed reminder and its scheduled time" width="1080" height="2400">
            </div>
          </div>
          <figcaption>Katala on Android</figcaption>
        </figure>
      </section>

      <section class="trust-band" aria-label="Privacy commitments">
        <div class="shell trust-inner">
          <span>Private by design.</span>
          <span><b>0</b> cloud accounts</span>
          <span><b>0</b> tracking SDKs</span>
          <span><b>0</b> ads</span>
        </div>
      </section>
    </div>

    <section id="watch-demo" class="section shell video-section" aria-labelledby="video-title">
      <div class="section-copy">
        <h2 id="video-title">Taglish feels natural.</h2>
        <p>Watch how &ldquo;Pay bills bukas ng 9am&rdquo; becomes a reminder for tomorrow at 9:00 AM. Katala understands the task, the day, and the time.</p>
        <a class="text-link" href="#how-it-works">Try your own reminder</a>
      </div>
      <figure class="video-demo">
        <video controls playsinline preload="none" :poster="demoPoster" width="1280" height="720" aria-label="Katala: Creating a Taglish reminder">
          <source :src="demoVideo" type="video/mp4">
          Your browser does not support video playback.
        </video>
        <figcaption>16-second walkthrough &middot; Android screenshots with on-screen instructions</figcaption>
      </figure>
    </section>

    <section id="how-it-works" class="section shell demo-section" aria-labelledby="demo-title">
      <div class="section-copy">
        <h2 id="demo-title">Try Katala<br>yourself.</h2>
        <p>Type a reminder in English or Taglish. Katala works out what you need to do and when.</p>
        <p class="demo-privacy">Try Katala’s reminder parser online. Save up to five sample reminders in this demo.</p>
        <a class="text-link demo-watch-link" href="#watch-demo">Watch the 16-second walkthrough</a>
      </div>
      <ReminderDemo />
    </section>

    <section id="features" ref="featuresSection" class="section features-section" aria-labelledby="features-title">
      <div class="shell">
        <div class="section-intro">
          <h2 id="features-title">Built for real life.</h2>
          <p>From a quick errand to the important things you can't afford to forget.</p>
        </div>
        <div class="feature-grid" :data-motion="featuresInView ? 'running' : 'paused'">
          <article class="feature-card feature-speak">
            <div class="feature-card-surface">
              <div class="phrase-showcase">
                <div class="phrase-strip" role="group" aria-label="Sample Taglish and English time phrases">
                  <button
                    v-for="(item, index) in phraseExamples"
                    :key="item.phrase"
                    type="button"
                    class="phrase-chip"
                    :class="{ 'is-active': activePhraseIndex === index }"
                    :aria-pressed="activePhraseIndex === index"
                    :lang="item.lang"
                    @click="selectPhrase(index)"
                  >
                    {{ item.phrase }}
                  </button>
                </div>
                <div class="phrase-parsed" aria-live="polite">
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="8" cy="8" r="6" />
                    <polyline points="8,4.75 8,8 10.25,9.5" />
                  </svg>
                  <Transition name="phrase-pop" mode="out-in">
                    <span :key="phraseExamples[activePhraseIndex].parsed">{{ phraseExamples[activePhraseIndex].parsed }}</span>
                  </Transition>
                </div>
              </div>
              <h3>Speak naturally.</h3>
              <p>“Bayad ng kuryente tuwing 15 at 30” works just like “Remind me tomorrow.” Understands English, Taglish slang, and PH paydays.</p>
            </div>
          </article>
          <article class="feature-card">
            <div class="feature-card-surface">
              <div class="micro-scene micro-routines" aria-hidden="true">
                <span
                  v-for="(day, index) in routineDays"
                  :key="index"
                  class="routine-day"
                  :style="{ '--i': index }"
                >
                  <span class="routine-dot">
                    <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="2.5,6.2 5,8.7 9.5,3.5" />
                    </svg>
                  </span>
                  <span class="routine-label">{{ day }}</span>
                </span>
              </div>
              <h3>Keep your routines &amp; paydays.</h3>
              <p>Set recurring reminders for daily habits, weekly tasks, monthly bills, and PH paydays like kinsenas, katapusan, and 15th &amp; 30th.</p>
            </div>
          </article>
          <article class="feature-card">
            <div class="feature-card-surface">
              <div class="micro-scene micro-nudge" aria-hidden="true">
                <div class="nudge-pill">
                  <span class="nudge-bell-wrap">
                    <span class="nudge-ring nudge-ring-a"></span>
                    <span class="nudge-ring nudge-ring-b"></span>
                    <svg class="nudge-bell" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4.2 6.5a3.8 3.8 0 0 1 7.6 0c0 3 1.2 4.1 1.7 4.6H2.5c.5-.5 1.7-1.6 1.7-4.6Z" />
                      <path d="M6.6 13.1a1.6 1.6 0 0 0 2.8 0" />
                    </svg>
                  </span>
                  <span class="nudge-copy">
                    <strong>Pay bills</strong>
                    <span class="nudge-meta">9:00 AM</span>
                  </span>
                  <span class="nudge-badge">+5m nudge</span>
                </div>
              </div>
              <h3>A little extra nudge.</h3>
              <p>Turn on Nag Mode follow-up alerts when one ping isn't enough, and get warned about nearby schedule conflicts.</p>
            </div>
          </article>
          <article class="feature-card">
            <div class="feature-card-surface">
              <div class="micro-scene micro-timeline" aria-hidden="true">
                <div class="timeline-row timeline-row-a">
                  <span class="timeline-time">3:00</span>
                  <span class="timeline-title">Call Mama</span>
                  <span class="timeline-pill">Messenger</span>
                </div>
                <div class="timeline-row timeline-row-b">
                  <span class="timeline-time">9:00</span>
                  <span class="timeline-title">Pay electricity</span>
                  <span class="timeline-conflict">Open GCash</span>
                </div>
              </div>
              <h3>Open apps in one tap.</h3>
              <p>Jump straight from your reminder into GCash, Maya, Messenger, Viber, Shopee, Grab, and 50+ PH apps—only showing apps installed on your phone.</p>
            </div>
          </article>
          <article class="feature-card feature-large feature-widgets">
            <div class="feature-card-surface">
              <div class="feature-widgets-copy">
                <h3>Right on your home screen.</h3>
                <p>Pin the Reminders list or compact Quick Bar to check off tasks and tap the mic for floating Taglish voice capture.</p>
                <ul class="widget-tags" aria-label="Android home screen widget options">
                  <li>4&times;2 Reminders</li>
                  <li>4&times;1 Quick Bar</li>
                  <li>Floating voice</li>
                </ul>
              </div>
              <img
                class="widget-preview"
                :src="widgetScreenshot"
                alt="Katala Android home screen widgets showing the 4x2 Reminders list and 4x1 Quick Bar with 1-tap voice capture"
                width="1008"
                height="1008"
                loading="lazy"
              >
            </div>
          </article>
        </div>
      </div>
    </section>

    <section id="privacy" class="section shell privacy-section" aria-labelledby="privacy-title">
      <div class="privacy-panel">
        <div class="privacy-art" aria-hidden="true">
          <div class="privacy-orbit orbit-outer"></div>
          <div class="privacy-orbit orbit-inner"></div>
          <div class="privacy-pulse"></div>
          <img :src="logo" width="160" height="160" alt="" loading="lazy">
        </div>
        <div class="privacy-copy">
          <h2 id="privacy-title">Your plans are yours.</h2>
          <p>Katala stores your reminders on your device. Reminder parsing happens locally, and optional Taglish voice uses your phone's built-in Speech Services. No sign-up, cloud backend, advertising, or analytics.</p>
          <a class="button button-light" href="privacy-policy/">Read our privacy policy</a>
        </div>
      </div>
    </section>

    <section id="beta" class="section shell beta-section" aria-labelledby="beta-title">
      <div class="section-copy">
        <span class="beta-eyebrow">Google Play Closed Beta &middot; Philippines</span>
        <h2 id="beta-title">Try Katala before launch.</h2>
        <p>We&rsquo;re running a 14-day closed beta on Google Play before public release. Pre-register your Android email to get early access and help shape Katala.</p>
        <ul class="beta-points" aria-label="Beta tester details">
          <li><span aria-hidden="true">✓</span> Free early access via Google Play</li>
          <li><span aria-hidden="true">✓</span> Android 8.0+ (Philippines launch)</li>
          <li><span aria-hidden="true">✓</span> 10 free active reminders &middot; optional one-time Pro</li>
        </ul>
      </div>
      <BetaSignup />
    </section>

    <section id="support" class="section shell support-section" aria-labelledby="support-title">
      <div class="section-copy">
        <h2 id="support-title">Frequently asked<br>questions.</h2>
        <p>Need a hand with Katala? Reach out and we'll help.</p>
        <a class="text-link" href="mailto:info-katala@bygab.dev">info-katala@bygab.dev</a>
      </div>
      <div class="faq">
        <details>
          <summary>Does Katala need an internet connection?</summary>
          <p>No. Reminders, Taglish text parsing, exact alarms, and storage all work completely offline with zero Katala servers. Taglish voice dictation uses your device's built-in Speech Services when online and automatically falls back to offline English voice or typing when you have no signal.</p>
        </details>
        <details>
          <summary>Can I speak in Taglish?</summary>
          <p>Yes. Katala parses everyday English and Taglish expressions locally on your phone, and uses Android's built-in Speech Services for mixed Taglish voice dictation when online. Without signal, you can type in Taglish or speak in English.</p>
        </details>
        <details>
          <summary>Where are my reminders stored?</summary>
          <p>Reminders and app preferences are stored locally on your device. Android cloud backup is disabled. Clearing app storage or uninstalling Katala removes your stored reminders.</p>
        </details>
        <details>
          <summary>Why did I miss a reminder?</summary>
          <p>Check notification and exact-alarm permissions in Android Settings. Some phones also restrict background activity through battery management. Katala includes reliability guidance in its settings.</p>
        </details>
        <details>
          <summary>How do 1-tap PH app actions work?</summary>
          <p>Mention an app like GCash, Maya, Messenger, Viber, Shopee, or Grab—or pick one manually when creating a reminder—and your alert gets a 1-tap launch button. Katala supports 60 everyday PH apps using Android's fixed package allowlist (never scanning all installed apps), and falls back to your built-in Phone or Messages app if you prefer.</p>
        </details>
        <details>
          <summary>Is Katala free?</summary>
          <p>Yes. You can keep up to 10 active reminders at a time for free—with Taglish voice, PH paydays, Nag Mode, and 1-tap app actions included. Optional Katala Pro is a one-time purchase (no subscription) for unlimited active reminders.</p>
        </details>
        <details>
          <summary>Where can I get Katala?</summary>
          <p>Katala is preparing for Google Play on Android. <a href="#beta">Pre-register for the Android beta</a> for early access, or email <a href="mailto:info-katala@bygab.dev">info-katala@bygab.dev</a>.</p>
        </details>
      </div>
    </section>

  </main>
  <SiteFooter />
</template>

