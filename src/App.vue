<script setup>
import { computed, ref } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import logo from '../assets/katala-icon.png'
import homeScreenshot from '../assets/app-home.png'
import previewScreenshot from '../assets/app-preview.png'

const examples = [
  {
    id: 'report',
    label: 'Work',
    phrase: '“Remind me to submit my report tomorrow at 3 pm.”',
    task: 'Submit my report',
    date: 'Tomorrow · 3:00 PM',
    extra: 'One-time reminder',
  },
  {
    id: 'call',
    label: 'Taglish call',
    phrase: '“Call Mama bukas ng 9am.”',
    task: 'Call Mama',
    date: 'Tomorrow · 9:00 AM',
    extra: 'Call action',
  },
  {
    id: 'routine',
    label: 'Daily routine',
    phrase: '“Water the plants every day at 7 am.”',
    task: 'Water the plants',
    date: 'Every day · 7:00 AM',
    extra: 'Repeating reminder',
  },
]

const selected = ref('report')
const example = computed(() => examples.find(item => item.id === selected.value))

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
  <main id="main">
    <section class="hero shell" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow"><span class="status-dot"></span> Your everyday reminder companion</p>
        <h1 id="hero-title" aria-label="Say it. Set it. Remember it.">
          <span class="hero-line"><span>Say it.</span></span>
          <span class="hero-line"><span>Set it.</span></span>
          <span class="hero-line"><em>Remember it.</em></span>
        </h1>
        <p class="hero-lead">Say what's on your mind. Katala turns everyday words into reminders, keeps your plans close, and lets you get on with life.</p>
        <div class="hero-actions">
          <a class="button" href="#how-it-works">See how it works <span aria-hidden="true">↓</span></a>
          <a class="text-link" href="privacy-policy.html">Made for privacy <span aria-hidden="true">↗</span></a>
        </div>
        <ul class="hero-points" aria-label="Katala benefits">
          <li><span aria-hidden="true">✓</span> Works offline</li>
          <li><span aria-hidden="true">✓</span> English &amp; Taglish</li>
          <li><span aria-hidden="true">✓</span> No account needed</li>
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

    <section id="how-it-works" class="section shell demo-section" aria-labelledby="demo-title">
      <div class="section-copy motion-reveal">
        <p class="eyebrow">How it works</p>
        <h2 id="demo-title">A thought becomes<br>a reminder.</h2>
        <p>Tap the microphone or type the way you normally speak. Katala works out the task and time. Review the details, then save.</p>
        <ol class="steps">
          <li><span>1</span><div><strong>Say or type it</strong><p>Use everyday English or Taglish.</p></div></li>
          <li><span>2</span><div><strong>Review your reminder</strong><p>Check the parsed title, date, and time.</p></div></li>
          <li><span>3</span><div><strong>Get reminded</strong><p>Complete, snooze, or open an action from your notification.</p></div></li>
        </ol>
      </div>
      <div class="demo-card motion-reveal">
        <div class="demo-card-top">
          <span class="demo-indicator"><span class="status-dot"></span> Example preview</span>
          <span>English + Taglish</span>
        </div>
        <div class="demo-input">
          <span class="mic-mark" aria-hidden="true"><span></span></span>
          <p id="demo-phrase" :key="example.id" class="example-change">{{ example.phrase }}</p>
        </div>
        <p class="demo-arrow" aria-hidden="true">↓</p>
        <div class="demo-result" aria-live="polite" aria-atomic="true">
          <div :key="example.id" class="demo-result-content example-change">
            <span class="demo-result-label"><span aria-hidden="true">✓</span> Ready to review</span>
            <strong id="demo-task">{{ example.task }}</strong>
            <p id="demo-date">{{ example.date }}</p>
            <div id="demo-extra" class="demo-extra">{{ example.extra }}</div>
          </div>
        </div>
        <div id="demo-options" class="demo-options">
          <p>Try an example</p>
          <div class="option-list" aria-label="Reminder examples">
            <button v-for="item in examples" :key="item.id" type="button" :data-example="item.id" :aria-pressed="selected === item.id" @click="selected = item.id">{{ item.label }}</button>
          </div>
        </div>
        <p class="demo-caption">Illustrative examples. No microphone or personal data is used here.</p>
      </div>
    </section>

    <section id="features" class="section features-section" aria-labelledby="features-title">
      <div class="shell">
        <div class="section-intro motion-reveal">
          <p class="eyebrow">The essentials, done thoughtfully</p>
          <h2 id="features-title">Built for real life.</h2>
          <p>From a quick errand to the important things you can't afford to forget.</p>
        </div>
        <div class="feature-grid">
          <article class="motion-reveal feature-card feature-large">
            <span class="feature-symbol" aria-hidden="true">“</span>
            <h3>Speak naturally.</h3>
            <p>“Pay the bills sa Friday” feels as natural as “Remind me tomorrow.” Katala understands common English and Taglish time expressions.</p>
            <div class="phrase-strip"><span lang="fil">“Bukas ng 9am”</span><span>“In 20 minutes”</span><span lang="fil">“Sa Lunes”</span></div>
          </article>
          <article class="motion-reveal feature-card">
            <span class="feature-symbol" aria-hidden="true">↻</span>
            <h3>Keep your routines.</h3>
            <p>Set recurring reminders for daily habits, weekly tasks, monthly bills, and more.</p>
          </article>
          <article class="motion-reveal feature-card">
            <span class="feature-symbol" aria-hidden="true">◷</span>
            <h3>A little extra nudge.</h3>
            <p>Configure follow-up alerts when a single notification isn't enough.</p>
          </article>
          <article class="motion-reveal feature-card">
            <span class="feature-symbol" aria-hidden="true">↗</span>
            <h3>Act right away.</h3>
            <p>Open a call, message, or link from a reminder when it's time to do something.</p>
          </article>
          <article class="motion-reveal feature-card">
            <span class="feature-symbol" aria-hidden="true">▦</span>
            <h3>See what's ahead.</h3>
            <p>Keep track of today, upcoming tasks, and completed reminders. Get warned about nearby schedule conflicts.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section shell privacy-section" aria-labelledby="privacy-title">
      <div class="privacy-panel motion-reveal">
        <div class="privacy-art" aria-hidden="true">
          <div class="privacy-orbit orbit-outer"></div><div class="privacy-orbit orbit-inner"></div>
          <img :src="logo" width="160" height="160" alt="" loading="lazy">
        </div>
        <div class="privacy-copy">
          <p class="eyebrow">Privacy, built in</p>
          <h2 id="privacy-title">Your plans are yours.</h2>
          <p>Katala stores your reminders on your device. Speech recognition, when supported, and reminder parsing happen locally. No sign-up, cloud backend, advertising, or analytics.</p>
          <a class="button button-light" href="privacy-policy.html">Read our privacy policy <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>

    <section id="support" class="section shell support-section" aria-labelledby="support-title">
      <div class="section-copy motion-reveal">
        <p class="eyebrow">Good to know</p>
        <h2 id="support-title">Frequently asked<br>questions.</h2>
        <p>Need a hand with Katala? Reach out and we'll help.</p>
        <a class="text-link" href="mailto:info-katala@bygab.dev">info-katala@bygab.dev <span aria-hidden="true">↗</span></a>
      </div>
      <div class="faq motion-reveal">
        <details>
          <summary>Does Katala need an internet connection?</summary>
          <p>Core reminder features work offline. On Android 12 and newer, voice input requires a supported on-device speech recognizer and installed speech resources. You can always type your reminders.</p>
        </details>
        <details>
          <summary>Can I speak in Taglish?</summary>
          <p>Yes. Katala understands common English and Filipino time expressions, including mixed-language commands. Voice transcription depends on the speech recognizer available on your phone.</p>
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
          <summary>Where can I get Katala?</summary>
          <p>Katala is built for Android. For release and availability information, email <a href="mailto:info-katala@bygab.dev">info-katala@bygab.dev</a>.</p>
        </details>
      </div>
    </section>

  </main>
  <SiteFooter />
</template>

