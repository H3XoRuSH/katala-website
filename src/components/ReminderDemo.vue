<script setup>
import { nextTick, ref } from 'vue'
import icon from '../../assets/katala-icon.png'
import { previewDemoReminder } from '../demoReminder.js'

const examples = [
  'Call Mama bukas ng 9am',
  'Submit my report in 20 minutes',
  'Water the plants every day at 7am',
]

const phrase = ref('')
const result = ref(null)
const saved = ref([])
const showSaved = ref(false)
const error = ref('')
const announcement = ref('')
const input = ref(null)
const reviewHeading = ref(null)
const savedHeading = ref(null)
let nextId = 0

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
    input.value?.focus()
    return
  }

  const parsed = previewDemoReminder(phrase.value)
  if (!parsed) {
    error.value = 'Try one of the example formats: bukas ng 9am, in 20 minutes, or every day at 7am.'
    await nextTick()
    input.value?.focus()
    return
  }
  result.value = parsed
  await nextTick()
  reviewHeading.value?.focus({ preventScroll: true })
}

async function editReminder() {
  clearPreview()
  await nextTick()
  input.value?.focus()
}

async function saveReminder() {
  if (!result.value) return
  const title = result.value.title
  saved.value.unshift({ ...result.value, id: ++nextId })
  clearPreview()
  phrase.value = ''
  showSaved.value = true
  announcement.value = `${title} saved in this demo.`
  await nextTick()
  savedHeading.value?.focus({ preventScroll: true })
}

async function startReminder() {
  showSaved.value = false
  await nextTick()
  input.value?.focus({ preventScroll: true })
}

async function viewReminders() {
  showSaved.value = true
  await nextTick()
  savedHeading.value?.focus({ preventScroll: true })
}

async function removeReminder(id) {
  const item = saved.value.find(reminder => reminder.id === id)
  saved.value = saved.value.filter(item => item.id !== id)
  announcement.value = `${item.title} removed from the demo.`
  if (!saved.value.length) showSaved.value = false
  await nextTick()
  if (saved.value.length) savedHeading.value?.focus({ preventScroll: true })
  else input.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="demo-card">
    <header class="demo-card-top">
      <span class="demo-brand"><img :src="icon" alt="" width="32" height="32"> Katala</span>
      <span>Web demo</span>
    </header>

    <div class="demo-announcement" role="status">{{ announcement }}</div>

    <div v-if="result" class="demo-view demo-result">
      <div class="demo-view-heading">
        <h3 ref="reviewHeading" tabindex="-1">Confirm reminder</h3>
        <button type="button" class="demo-text-button" @click="editReminder">Edit</button>
      </div>
      <p class="demo-original">&ldquo;{{ phrase }}&rdquo;</p>
      <div class="demo-task">
        <span>Reminder</span>
        <strong>{{ result.title }}</strong>
      </div>
      <dl class="demo-details">
        <div><dt>When</dt><dd>{{ dateFormatter.format(result.scheduledTime) }}</dd></div>
        <div><dt>Repeat</dt><dd>{{ result.recurrence }}</dd></div>
      </dl>
      <button class="button demo-primary" type="button" @click="saveReminder">Save reminder</button>
    </div>

    <div v-else-if="showSaved" class="demo-view demo-saved">
      <div class="demo-view-heading"><h3 ref="savedHeading" tabindex="-1">Reminders <span>{{ saved.length }}</span></h3></div>
      <ul aria-label="Saved demo reminders">
        <li v-for="item in saved" :key="item.id">
          <div class="demo-reminder-copy"><strong>{{ item.title }}</strong><p>{{ dateFormatter.format(item.scheduledTime) }}</p><small v-if="item.recurrence !== 'Does not repeat'">{{ item.recurrence }}</small></div>
          <button class="demo-text-button demo-remove" type="button" :aria-label="`Remove ${item.title}`" @click="removeReminder(item.id)">Remove</button>
        </li>
      </ul>
      <button type="button" class="button demo-primary" @click="startReminder">New reminder</button>
    </div>

    <div v-else class="demo-view">
      <form novalidate @submit.prevent="preview">
        <div class="demo-view-heading demo-compose-heading">
          <label for="reminder-phrase" class="demo-label">New reminder</label>
          <button v-if="saved.length" type="button" class="demo-text-button" @click="viewReminders">Reminders ({{ saved.length }})</button>
        </div>
        <div class="demo-composer" :class="{ 'demo-composer-invalid': error }">
          <textarea
            id="reminder-phrase"
            ref="input"
            v-model="phrase"
            name="reminder"
            rows="2"
            maxlength="240"
            required
            :aria-invalid="Boolean(error)"
            :aria-describedby="error ? 'demo-error demo-caption' : 'demo-caption'"
            placeholder="What do you need to remember?"
            @input="clearPreview"
          ></textarea>
          <button class="button demo-primary" type="submit">Review reminder</button>
        </div>
        <p id="demo-error" class="demo-error" role="alert">{{ error }}</p>
      </form>
      <div class="demo-options">
        <p>Or try one of these</p>
        <div class="option-list" role="group" aria-label="Reminder examples">
          <button v-for="example in examples" :key="example" type="button" @click="useExample(example)">{{ example }}</button>
        </div>
      </div>
    </div>
    <p id="demo-caption" class="demo-caption">This demo supports a few example formats. Reminders stay on this page and won't send notifications.</p>
  </div>
</template>
