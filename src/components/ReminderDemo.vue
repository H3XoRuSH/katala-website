<script setup>
import { nextTick, ref } from 'vue'
import icon from '../../assets/katala-icon.png'
import { previewDemoReminder } from '../demoReminder.js'
import { requestDemoPreview } from '../demoService.js'

const examples = [
  'Bayad ng kuryente sa GCash tuwing 15 at 30',
  'Tawagan si Mama sa makalawa ng 3pm',
  'Drink water in 20 minutes',
]

const phrase = ref('')
const result = ref(null)
const saved = ref([])
const showSaved = ref(false)
const error = ref('')
const announcement = ref('')
const loading = ref(false)
const shakeComposer = ref(false)
const viewDirection = ref('forward')
const pendingFocus = ref(null)
const input = ref(null)
const verification = ref(null)
const reviewHeading = ref(null)
const savedHeading = ref(null)
let nextId = 0

function triggerShake() {
  shakeComposer.value = false
  requestAnimationFrame(() => {
    shakeComposer.value = true
  })
}

function handleAfterEnter() {
  const target = pendingFocus.value
  pendingFocus.value = null
  if (target === 'review') reviewHeading.value?.focus({ preventScroll: true })
  else if (target === 'saved') savedHeading.value?.focus({ preventScroll: true })
  else if (target === 'input') input.value?.focus({ preventScroll: true })
}

const localPreview = import.meta.env.DEV
const demoLimit = 5

const issueMessages = {
  missingTitle: 'Include a task, such as “Pay bills”.',
  missingTime: 'Include a date and time, such as “bukas ng 9am”.',
  ambiguousTime: 'Specify AM or PM, or a 24-hour time.',
  timeInPast: 'Choose a time in the future.',
  unrecognizedIntent: 'Try a task followed by when you want to be reminded.',
  invalidUrl: 'Check the web address in your reminder.',
  incompleteAction: 'Include who you want to contact.',
}

const actionLabels = {
  CALL: 'Call action',
  TEXT: 'Text action',
  EMAIL: 'Email action',
  OPEN_URL: 'Open link action',
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
})

function clearPreview() {
  result.value = null
  error.value = ''
  announcement.value = ''
}

function useExample(example) {
  phrase.value = example
  preview()
}

async function preview() {
  clearPreview()
  if (!phrase.value.trim()) {
    error.value = 'Type a reminder to get started.'
    triggerShake()
    input.value?.focus()
    return
  }

  loading.value = true
  try {
    const parsed = localPreview
      ? previewDemoReminder(phrase.value)
      : await requestDemoPreview(phrase.value.trim(), verification.value)
    if (!parsed) {
      error.value = 'Try one of the example formats: bukas ng 9am, in 20 minutes, or every day at 7am.'
      triggerShake()
      return
    }
    if (parsed.issues?.length || !parsed.title || parsed.scheduledTime == null) {
      error.value = parsed.issues?.filter(issue => issue !== 'unrecognizedIntent' || parsed.issues.length === 1)
        .map(issue => issueMessages[issue] || 'Check the reminder details.').join(' ')
        || 'Include a task and a time in your reminder.'
      triggerShake()
      return
    }
    viewDirection.value = 'forward'
    pendingFocus.value = 'review'
    result.value = parsed
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'The demo is unavailable. Please try again.'
    triggerShake()
  } finally {
    loading.value = false
    if (error.value) {
      await nextTick()
      input.value?.focus()
    }
  }
}

async function editReminder() {
  viewDirection.value = 'back'
  pendingFocus.value = 'input'
  clearPreview()
}

async function saveReminder() {
  if (!result.value || saved.value.length >= demoLimit) return
  const title = result.value.title
  saved.value.unshift({ ...result.value, id: ++nextId })
  viewDirection.value = 'forward'
  pendingFocus.value = 'saved'
  clearPreview()
  phrase.value = ''
  showSaved.value = true
  announcement.value = `${title} saved in this demo.`
}

async function startReminder() {
  if (saved.value.length >= demoLimit) return
  viewDirection.value = 'back'
  pendingFocus.value = 'input'
  showSaved.value = false
}

async function viewReminders() {
  viewDirection.value = 'forward'
  pendingFocus.value = 'saved'
  showSaved.value = true
}

async function removeReminder(id) {
  const item = saved.value.find(reminder => reminder.id === id)
  saved.value = saved.value.filter(item => item.id !== id)
  announcement.value = `${item.title} removed from the demo.`
  if (!saved.value.length) {
    viewDirection.value = 'back'
    pendingFocus.value = 'input'
    showSaved.value = false
    return
  }
  await nextTick()
  savedHeading.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="demo-card">
    <header class="demo-card-top">
      <span class="demo-brand"><img :src="icon" alt="" width="32" height="32"> Katala</span>
      <span>Web demo</span>
    </header>

    <div class="demo-announcement" role="status">{{ announcement }}</div>

    <div class="demo-stage">
      <Transition
        :name="viewDirection === 'forward' ? 'demo-pane-forward' : 'demo-pane-back'"
        mode="out-in"
        @after-enter="handleAfterEnter"
      >
        <div v-if="result" key="confirm" class="demo-view demo-result">
          <div class="demo-view-heading">
            <h3 ref="reviewHeading" tabindex="-1">Confirm reminder</h3>
            <button type="button" class="demo-text-button" @click="editReminder">Edit</button>
          </div>
          <p class="demo-original">&ldquo;{{ phrase }}&rdquo;</p>
          <div class="demo-task">
            <span>{{ actionLabels[result.intent] || 'Reminder' }}</span>
            <strong>{{ result.title }}</strong>
          </div>
          <dl class="demo-details">
            <div><dt>When</dt><dd>{{ dateFormatter.format(result.scheduledTime) }}</dd></div>
            <div><dt>Repeat</dt><dd>{{ result.recurrence }}</dd></div>
            <div v-if="result.actionLabel"><dt>App action</dt><dd>{{ result.actionLabel }}</dd></div>
          </dl>
          <button class="button demo-primary" type="button" @click="saveReminder">Save reminder</button>
        </div>

        <div v-else-if="showSaved" key="saved" class="demo-view demo-saved">
          <div class="demo-view-heading">
            <h3 ref="savedHeading" tabindex="-1">Reminders <span>{{ saved.length }}/{{ demoLimit }}</span></h3>
          </div>
          <TransitionGroup name="demo-list" tag="ul" aria-label="Saved demo reminders">
            <li v-for="item in saved" :key="item.id">
              <div class="demo-reminder-copy">
                <span class="demo-saved-check" aria-hidden="true">
                  <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="2.2,6.3 4.8,8.8 9.8,3.4" />
                  </svg>
                </span>
                <div class="demo-reminder-text">
                  <strong>{{ item.title }}</strong>
                  <p>{{ dateFormatter.format(item.scheduledTime) }}</p>
                  <small v-if="item.recurrence !== 'Does not repeat' || item.actionLabel">
                    {{ [item.recurrence !== 'Does not repeat' ? item.recurrence : null, item.actionLabel].filter(Boolean).join(' · ') }}
                  </small>
                </div>
              </div>
              <button class="demo-text-button demo-remove" type="button" :aria-label="`Remove ${item.title}`" @click="removeReminder(item.id)">Remove</button>
            </li>
          </TransitionGroup>
          <p v-if="saved.length >= demoLimit" class="demo-limit">You've reached five demo reminders. Remove one to try another.</p>
          <button v-else type="button" class="button demo-primary" @click="startReminder">New reminder</button>
        </div>

        <div v-else key="compose" class="demo-view">
          <form novalidate @submit.prevent="preview">
            <div class="demo-view-heading demo-compose-heading">
              <label for="reminder-phrase" class="demo-label">New reminder</label>
              <button v-if="saved.length" type="button" class="demo-text-button" :disabled="loading" @click="viewReminders">Reminders ({{ saved.length }})</button>
            </div>
            <div
              class="demo-composer"
              :class="{ 'demo-composer-invalid': error, 'demo-composer-shake': shakeComposer }"
              @animationend="shakeComposer = false"
            >
              <textarea
                id="reminder-phrase"
                ref="input"
                v-model="phrase"
                name="reminder"
                rows="2"
                maxlength="240"
                required
                :disabled="loading"
                :aria-invalid="Boolean(error)"
                :aria-describedby="error ? 'demo-error demo-caption' : 'demo-caption'"
                placeholder="What do you need to remember?"
                @input="clearPreview"
              ></textarea>
              <button class="button demo-primary" :class="{ 'demo-primary-loading': loading }" type="submit" :disabled="loading">{{ loading ? 'Reviewing…' : 'Review reminder' }}</button>
            </div>
            <div v-if="!localPreview" ref="verification" class="demo-verification"></div>
            <p id="demo-error" class="demo-error" role="alert">{{ error }}</p>
          </form>
          <div class="demo-options">
            <p>Or try one of these</p>
            <div class="option-list" role="group" aria-label="Reminder examples">
              <button v-for="example in examples" :key="example" type="button" :disabled="loading" @click="useExample(example)">{{ example }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
    <p id="demo-caption" class="demo-caption">{{ localPreview ? 'Local preview supports a few example formats.' : 'Your phrase and timezone are sent to Katala’s preview service. Cloudflare verifies requests.' }} Demo reminders stay on this page and won't send notifications.</p>
  </div>
</template>
